// SOUR RIOT news collector — a Cloudflare Worker that runs on a schedule.
//
// Every run it:
//   1. reads the next few RSS sources (oldest first) and saves new stories
//   2. (optional) asks Claude to check new user posts and flagged items
//   3. clears out old stories nobody engaged with, so the free database stays small
//
// Secrets to set in Cloudflare (Worker → Settings → Variables and Secrets):
//   SUPABASE_URL          https://xxxx.supabase.co
//   SUPABASE_SERVICE_KEY  the "service_role" key (keep it secret)
//   ANTHROPIC_API_KEY     optional, turns on AI moderation
//   RUN_SECRET            optional, lets you trigger a run from the browser

import { parseFeed, tagTopics } from './rss.js';

const UA = 'SourRiotBot/1.0 (+https://sourriot.com)';

function db(env) {
  const base = env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1';
  const headers = {
    apikey: env.SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`,
    'Content-Type': 'application/json',
  };
  async function call(method, path, body, prefer) {
    const res = await fetch(base + path, {
      method,
      headers: prefer ? { ...headers, Prefer: prefer } : headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`${method} ${path.split('?')[0]} → ${res.status} ${(await res.text()).slice(0, 200)}`);
    const t = await res.text();
    return t ? JSON.parse(t) : null;
  }
  return {
    get: (p) => call('GET', p),
    post: (p, b, prefer) => call('POST', p, b, prefer),
    patch: (p, b) => call('PATCH', p, b, 'return=minimal'),
    del: (p) => call('DELETE', p, undefined, 'return=minimal'),
  };
}

async function fetchWithTimeout(url, ms = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' },
      cf: { cacheTtl: 300 },
    });
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------- collect
async function collect(env, log) {
  const D = db(env);
  const batch = Math.max(1, Math.min(15, parseInt(env.BATCH || '5', 10)));
  const maxAgeMs = 3 * 24 * 3600 * 1000;

  const [sources, topics] = await Promise.all([
    D.get(`/sources?active=eq.true&select=*&order=last_fetched.asc.nullsfirst&limit=${batch}`),
    D.get('/topics?select=slug,keywords&order=sort.asc'),
  ]);

  for (const s of sources) {
    const now = new Date().toISOString();
    try {
      const res = await fetchWithTimeout(s.feed_url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const entries = parseFeed(xml, 25).filter((e) => Date.now() - Date.parse(e.published) < maxAgeMs);
      if (!entries.length && !/<(item|entry)[\s>]/i.test(xml)) throw new Error('No stories found in feed');

      const rows = entries.map((e) => ({
        kind: s.type,
        source_id: s.id,
        title: e.title,
        summary: e.summary || null,
        url: e.url,
        image_url: e.image || null,
        lang: s.lang,
        topics: tagTopics(`${e.title} ${e.summary}`, topics, s.default_topic),
        verified: !!s.verified,
        status: 'published',
        published_at: e.published,
      }));
      if (rows.length) {
        await D.post('/items?on_conflict=url', rows, 'resolution=ignore-duplicates,return=minimal');
      }
      await D.patch(`/sources?id=eq.${s.id}`, { last_fetched: now, last_ok: now, fail_count: 0, last_error: null });
      log.push(`✓ ${s.name}: ${rows.length} stories`);
    } catch (err) {
      const fails = (s.fail_count || 0) + 1;
      await D.patch(`/sources?id=eq.${s.id}`, {
        last_fetched: now, fail_count: fails, last_error: String(err.message || err).slice(0, 300),
        active: fails < 10,
      }).catch(() => {});
      log.push(`✗ ${s.name}: ${err.message || err}${fails >= 10 ? ' (switched off after 10 failures)' : ''}`);
    }
  }
}

// ---------------------------------------------------------------- AI moderation
const MOD_PROMPT = `You are the first-pass moderator for Sour Riot, an Indian news and discussion site.
Judge the post below against these rules:
- No hate speech or slurs against any group, no harassment or threats, no doxxing.
- No sexual content, no graphic violence, no content that endangers children.
- No spam, scams, or ads.
- Claims about real people must not be presented as fact without a source; gossip and rumours about private people are not allowed.
- Obvious misinformation (contradicted by well-established facts) should be held for review.
- Strong opinions, criticism of public figures and governments, and controversial topics ARE allowed.

Reply with ONLY a JSON object, no other text:
{"verdict": "ok" | "review" | "block", "reason": "<one short sentence>"}
Use "block" only for clear violations, "review" when a human should look, otherwise "ok".`;

async function askClaude(env, text) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: env.MODEL || 'claude-haiku-5-5',
      max_tokens: 200,
      system: MOD_PROMPT,
      messages: [{ role: 'user', content: text.slice(0, 6000) }],
    }),
  });
  if (!res.ok) throw new Error(`Claude API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const out = (data.content || []).map((c) => c.text || '').join('');
  const m = out.match(/\{[\s\S]*\}/);
  const parsed = m ? JSON.parse(m[0]) : {};
  const verdict = ['ok', 'review', 'block'].includes(parsed.verdict) ? parsed.verdict : 'review';
  return { verdict, reason: String(parsed.reason || '').slice(0, 300) };
}

function postText(it, extra = '') {
  return [
    `Label: ${it.label || '-'}`, `Topics: ${(it.topics || []).join(', ')}`, `Title: ${it.title}`,
    it.summary ? `Summary: ${it.summary}` : '', it.body ? `Body: ${it.body}` : '',
    it.url ? `Link: ${it.url}` : '', it.image_url ? '(has a photo)' : '', it.video_url ? '(has a video)' : '', extra,
  ].filter(Boolean).join('\n');
}

async function moderate(env, log) {
  if (!env.ANTHROPIC_API_KEY) return;
  const D = db(env);
  const max = 5;

  // new user posts (pending or published) that have not been checked
  const fresh = await D.get(`/items?kind=eq.user&ai_checked_at=is.null&status=in.(pending,published)&select=*&order=created_at.asc&limit=${max}`);
  for (const it of fresh) {
    try {
      const r = await askClaude(env, postText(it));
      const patch = { ai_verdict: r.verdict, ai_reason: r.reason, ai_checked_at: new Date().toISOString() };
      if (it.status === 'published' && r.verdict === 'block') {
        patch.status = 'hidden';
        patch.mod_note = `Hidden by AI check: ${r.reason}`;
      }
      await D.patch(`/items?id=eq.${it.id}`, patch);
      log.push(`AI post #${it.id}: ${r.verdict}`);
    } catch (err) {
      log.push(`AI post #${it.id} failed: ${err.message}`);
      break;
    }
  }

  // flagged items with open flags the AI has not reviewed yet
  const flags = await D.get('/flags?status=eq.open&ai_verdict=is.null&select=id,item_id,reason,note&order=created_at.asc&limit=30');
  const byItem = {};
  for (const f of flags) (byItem[f.item_id] ||= []).push(f);
  for (const itemId of Object.keys(byItem).slice(0, max)) {
    try {
      const [it] = await D.get(`/items?id=eq.${itemId}&select=*`);
      if (!it) continue;
      const reasons = byItem[itemId].map((f) => `${f.reason}${f.note ? ` (${f.note})` : ''}`).join('; ');
      const r = await askClaude(env, postText(it, `Readers flagged this for: ${reasons}`));
      if (r.verdict === 'block' && it.status === 'published' && it.kind === 'user' && !it.verified) {
        await D.patch(`/items?id=eq.${itemId}`, { status: 'hidden', mod_note: `Hidden after flags + AI check: ${r.reason}` });
      }
      const ids = byItem[itemId].map((f) => f.id).join(',');
      await D.patch(`/flags?id=in.(${ids})`, { ai_verdict: `${r.verdict}: ${r.reason}`.slice(0, 300) });
      log.push(`AI flags on #${itemId}: ${r.verdict}`);
    } catch (err) {
      log.push(`AI flags #${itemId} failed: ${err.message}`);
      break;
    }
  }
}

// ---------------------------------------------------------------- cleanup
async function cleanup(env, log) {
  const D = db(env);
  const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  await D.del(`/items?kind=neq.user&published_at=lt.${cutoff}&comment_count=eq.0&up_count=eq.0&down_count=eq.0`);
  log.push('cleanup done');
}

async function runAll(env) {
  const log = [];
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) {
    return ['Missing SUPABASE_URL or SUPABASE_SERVICE_KEY secret'];
  }
  for (const step of [collect, moderate, cleanup]) {
    try { await step(env, log); } catch (err) { log.push(`${step.name} error: ${err.message || err}`); }
  }
  return log;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runAll(env).then((log) => console.log(log.join('\n'))));
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/run') {
      if (!env.RUN_SECRET || url.searchParams.get('key') !== env.RUN_SECRET) {
        return new Response('Forbidden', { status: 403 });
      }
      const log = await runAll(env);
      return new Response(log.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    return new Response('Sour Riot collector is running. It works on a schedule.', {
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  },
};
