// =====================================================================
//  SOUR RIOT · app
// =====================================================================
import { api, onAuth, DEMO, config, takeNotice } from './api.js';
import { VEDAS, THEMES, HYMNS, COMMENTARY } from './vedas.js';

// ---------------------------------------------------------------- helpers
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const attr = esc;
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') || /^blob:/i.test(u || '') ? u : '');

const LANGS = { en: 'English', hi: 'हिन्दी', kn: 'ಕನ್ನಡ', ta: 'தமிழ்', te: 'తెలుగు', mr: 'मराठी', pa: 'ਪੰਜਾਬੀ', bn: 'বাংলা' };
const LANG_EN = { en: 'English', hi: 'Hindi', kn: 'Kannada', ta: 'Tamil', te: 'Telugu', mr: 'Marathi', pa: 'Punjabi', bn: 'Bengali' };
const KINDS = { outlet: 'Outlet', blog: 'Blog', reddit: 'Reddit', factcheck: 'Fact-check', user: 'Member post' };
const POST_LABELS = { news: 'News', opinion: 'Opinion', question: 'Question', eyewitness: 'Eyewitness', analysis: 'Analysis' };
const FLAG_REASONS = { misinformation: 'False or misleading', hate: 'Hate or slurs', harassment: 'Harassment or threats', spam: 'Spam or scam', nsfw: 'Sexual content', violence: 'Graphic violence', copyright: 'Copied without credit', other: 'Something else' };

function ago(iso) {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
const n = (x) => (x >= 1000 ? (x / 1000).toFixed(x >= 10000 ? 0 : 1) + 'k' : String(x ?? 0));
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

const I = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13"/></svg>',
  src: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  google: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8Z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1-3.8 1-2.9 0-5.4-2-6.3-4.6H2.1v2.8A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.7 14a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 9.9L5.7 14Z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.6 2.8C6.6 7.3 9.1 5.4 12 5.4Z"/></svg>',
};

function toast(msg, err = false) {
  $$('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.setAttribute('role', err ? 'alert' : 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3600);
}
const fail = (e) => toast(e?.message || String(e), true);

// ---------------------------------------------------------------- state
const S = {
  user: null, profile: null, topics: [],
  view: localStorage.getItem('sr_view') || null,
  feed: null, bgKey: null, sheetOpen: false, sheetViaClick: false, lastFocus: null,
  ob: null, edit: null, compose: null, adminTab: 'queue', vedaMode: 'veda', layers: { sa: true, tr: true, en: true },
};
const isStaff = () => ['admin', 'moderator'].includes(S.profile?.role);
const isAdmin = () => S.profile?.role === 'admin';
const trusted = () => {
  const p = S.profile; if (!p) return false;
  return p.is_verified || isStaff() || (p.approved_posts >= 3 && Date.now() - Date.parse(p.created_at) > 7 * 86400e3);
};
const topicName = (slug) => S.topics.find((t) => t.slug === slug)?.name || slug;
const currentView = () => S.view || S.profile?.feed_view || 'cards';

// ---------------------------------------------------------------- routing
function parseHash(h = location.hash) {
  const raw = (h || '#/').replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { parts, q: new URLSearchParams(qs || ''), key: '#' + raw };
}
const PUBLIC = ['login', 'legal', 'grievance'];
const go = (h) => { if (location.hash === h) onRoute(); else location.hash = h; };

async function onRoute() {
  const r = parseHash();
  const first = r.parts[0] || '';

  if (!S.user && !PUBLIC.includes(first)) return renderLogin();
  if (S.user && first === 'login') return go('#/');
  if (S.user && S.profile && (!S.profile.onboarded || !S.profile.handle) && !PUBLIC.includes(first)) return renderOnboarding();

  if (first === 'item' && r.parts[1]) {
    if (!S.bgKey || !$('#page')) renderPage(parseHash(S.bgKey || '#/'));
    return openSheet(r.parts[1]);
  }
  const wasSheet = S.sheetOpen;
  closeSheet();
  if (wasSheet && r.key === S.bgKey && $('#page')) return;
  renderPage(r);
}

// ---------------------------------------------------------------- layout
function shell(content, active) {
  const p = S.profile;
  const view = currentView();
  const showSwitch = ['feed', 'board', 'fresh', 'topic', 'search'].includes(active);
  const tabs = [['feed', '#/', 'My Feed'], ['board', '#/board', 'Riot Board'], ['fresh', '#/fresh', 'Fresh Voices'], ['topics', '#/topics', 'Topics'], ['vedas', '#/vedas', 'Vedas']];
  return `
  ${DEMO ? '<div class="demo-banner">Demo mode with sample data. Add your Supabase keys in <b>config.js</b> to go live.</div>' : ''}
  <header class="topbar">
    <div class="wrap">
      <div class="topbar-row">
        <a class="wordmark" href="#/" aria-label="Sour Riot home">SOUR RIOT</a>
        <span class="topbar-spacer"></span>
        ${showSwitch ? `<div class="seg hide-sm" role="group" aria-label="Feed view">
          ${['lite', 'cards', 'stream'].map((v) => `<button data-act="view" data-v="${v}" aria-pressed="${view === v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}
        </div>` : ''}
        <a class="icon-btn" href="#/search" aria-label="Search">${I.search}</a>
        <a class="avatar" href="#/me" aria-label="Your profile">${esc((p?.handle || p?.display_name || '?')[0].toUpperCase())}</a>
      </div>
      <nav class="tabs" aria-label="Sections">
        ${tabs.map(([k, h, l]) => `<a class="tab" href="${h}" ${active === k ? 'aria-current="page"' : ''}>${l}</a>`).join('')}
        ${isStaff() ? `<a class="tab" href="#/admin" ${active === 'admin' ? 'aria-current="page"' : ''}>Moderation</a>` : ''}
      </nav>
      ${showSwitch ? `<div class="seg" role="group" aria-label="Feed view" style="margin:0 0 10px" data-sm-only>
          ${['lite', 'cards', 'stream'].map((v) => `<button data-act="view" data-v="${v}" aria-pressed="${view === v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}
        </div>` : ''}
    </div>
  </header>
  <main id="page" class="wrap">${content}</main>
  <footer class="site-foot wrap">
    <div class="foot-links">
      <a href="#/legal/guidelines">Community guidelines</a><a href="#/legal/terms">Terms</a><a href="#/legal/privacy">Privacy</a>
      <a href="#/grievance">Report content / Grievance officer</a><a href="#/premium">Premium</a>
    </div>
  </footer>
  ${active !== 'post' ? `<a class="fab" href="#/post">${I.plus}<span>Post</span></a>` : ''}`;
}

function mount(html, active) {
  $('#app').innerHTML = shell(html, active);
  const sm = $('[data-sm-only]');
  if (sm) sm.classList.toggle('hidden', window.innerWidth > 560);
}

// ---------------------------------------------------------------- page router
function renderPage(r) {
  const [a, b, c] = r.parts;
  S.bgKey = r.key;
  window.scrollTo(0, 0);
  switch (a) {
    case undefined: return feedPage('feed');
    case 'board': return feedPage('board');
    case 'fresh': return feedPage('fresh');
    case 'topics': return topicsPage();
    case 'topic': return feedPage('topic', { topic: b });
    case 'search': return searchPage(r.q.get('q') || '');
    case 'vedas': return b ? (c ? hymnPage(b, c) : vedaPage(b)) : vedasHome();
    case 'post': return composePage();
    case 'me': return mePage();
    case 'admin': return isStaff() ? adminPage() : go('#/');
    case 'premium': return premiumPage();
    case 'legal': return legalPage(b);
    case 'grievance': return grievancePage();
    default: return mount(`<div class="empty"><h1 class="h-page">Page not found</h1><p class="muted">That link doesn't go anywhere.</p><a class="btn primary" href="#/">Go to your feed</a></div>`, '');
  }
}

// ---------------------------------------------------------------- story rendering
function badges(it, opts = {}) {
  const b = [`<span class="badge b-${it.kind}">${KINDS[it.kind] || it.kind}</span>`];
  if (it.verified || it.author_verified) b.push('<span class="badge b-verified">Verified</span>');
  else if (it.kind === 'user') b.push('<span class="badge b-unverified">Unverified</span>');
  if (it.label) b.push(`<span class="badge b-label">${POST_LABELS[it.label] || it.label}</span>`);
  if (opts.status && it.status !== 'published') b.push(`<span class="badge b-status-${it.status}">${it.status[0].toUpperCase() + it.status.slice(1)}</span>`);
  if (it.lang && it.lang !== 'en') b.push(`<span class="badge b-lang" title="${LANG_EN[it.lang] || it.lang}">${esc(LANGS[it.lang] || it.lang)}</span>`);
  return `<div class="badges">${b.join('')}</div>`;
}
function who(it) {
  if (it.kind === 'user') return `@${esc(it.author_handle || 'member')}`;
  return esc(it.source_name || host(it.url) || 'Source');
}
function meta(it) {
  return `<div class="meta"><span>${who(it)}</span><span>${ago(it.published_at)}</span>${it.topics?.[0] ? `<span>${esc(topicName(it.topics[0]))}</span>` : ''}</div>`;
}
function actions(it) {
  return `<div class="actions">
    <button class="act up" data-act="vote" data-id="${it.id}" data-v="1" aria-pressed="${it.my_vote === 1}" aria-label="Upvote, ${it.up_count} so far">${I.up}<span>${n(it.up_count)}</span></button>
    <button class="act down" data-act="vote" data-id="${it.id}" data-v="-1" aria-pressed="${it.my_vote === -1}" aria-label="Downvote">${I.down}</button>
    <a class="act inline" href="#/item/${it.id}" data-act="open" aria-label="${it.comment_count} comments">${I.comment}<span>${n(it.comment_count)}</span></a>
    ${it.needs_source_count ? `<span class="act src" aria-pressed="${it.my_needs_source}" title="People asking for a source">${I.src}<span>${n(it.needs_source_count)}</span></span>` : ''}
  </div>`;
}
function storyHTML(it, view) {
  const hit = `<a class="story-hit" href="#/item/${it.id}" data-act="open" aria-label="${attr(it.title)}"></a>`;
  const img = safeUrl(it.image_url);
  const text = it.summary || (it.body ? it.body.slice(0, 220) : '');
  if (view === 'cards') {
    const word = topicName(it.topics?.[0] || '') || KINDS[it.kind];
    const sub = it.kind === 'user' ? `@${it.author_handle || 'member'}` : (it.source_name || '');
    const tint = `--ang:${(it.id * 67) % 360}deg;--ga:${0.18 + ((it.id * 13) % 20) / 100};--pa:${0.26 + ((it.id * 29) % 24) / 100}`;
    return `<article class="story" data-story="${it.id}">${hit}
      <div class="cover" style="${tint}">${img ? `<img src="${attr(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.nextElementSibling.classList.remove('hidden');this.remove()">` : ''}<div class="cover-word ${img ? 'hidden' : ''}" aria-hidden="true"><span>${esc(word)}<small>${esc(sub)}</small></span></div></div>
      <div class="body">${badges(it)}<h2 class="story-title">${esc(it.title)}</h2>${text ? `<p class="story-sum">${esc(text)}</p>` : ''}${meta(it)}${actions(it)}</div>
    </article>`;
  }
  if (view === 'stream') {
    const name = it.kind === 'user' ? (it.author_handle || 'm') : (it.source_name || 'S');
    const vid = safeUrl(it.video_url);
    return `<article class="story" data-story="${it.id}">${hit}
      <div class="src-dot ${it.kind === 'user' ? 'avatar' : ''}" aria-hidden="true">${esc(name[0].toUpperCase())}</div>
      <div><div class="meta"><span class="who" style="color:var(--ink)">${who(it)}</span><span>${ago(it.published_at)}</span></div>
        <div style="margin-top:6px">${badges(it)}</div>
        <h2 class="story-title">${esc(it.title)}</h2>${text ? `<p class="story-sum">${esc(text)}</p>` : ''}
        ${vid ? `<div class="media"><video src="${attr(vid)}" muted playsinline preload="metadata"></video></div>` : img ? `<div class="media"><img src="${attr(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></div>` : ''}
        ${actions(it)}</div>
    </article>`;
  }
  return `<article class="story" data-story="${it.id}">${hit}${badges(it)}<h2 class="story-title">${esc(it.title)}</h2>${meta(it)}<div style="margin-top:8px">${actions(it)}</div></article>`;
}

// ---------------------------------------------------------------- feed pages
function feedHead(tab, opts) {
  const p = S.profile;
  if (tab === 'feed') {
    const f = [...p.topics.map((t) => `<span class="badge b-outlet">${esc(topicName(t))}</span>`), ...p.keywords.map((k) => `<span class="badge b-verified">“${esc(k)}”</span>`), ...p.blocked.map((k) => `<span class="badge b-unverified">Muted: ${esc(k)}</span>`)];
    return `<div class="feed-head"><div class="filters">${f.length ? f.join('') : '<span class="muted small">No topics or keywords yet, so you see everything in your languages.</span>'}</div><a class="btn small" href="#/me">Edit filters</a></div>`;
  }
  if (tab === 'board') {
    const sort = opts.sort || 'hot';
    return `<div class="feed-head"><div><h1 class="h-page">Riot Board</h1><p class="muted small" style="margin:0">What everyone is voting on, across your languages.</p></div>
      <div class="seg" role="group" aria-label="Sort"><button data-act="sort" data-v="hot" aria-pressed="${sort === 'hot'}">Hot now</button><button data-act="sort" data-v="top" aria-pressed="${sort === 'top'}">Top this week</button></div></div>`;
  }
  if (tab === 'fresh') return `<div class="feed-head"><div><h1 class="h-page">Fresh Voices</h1><p class="muted small" style="margin:0">The best posts from new and smaller members. No big accounts here.</p></div></div>`;
  if (tab === 'topic') {
    const t = S.topics.find((x) => x.slug === opts.topic);
    const following = p.topics.includes(opts.topic);
    return `<div class="feed-head"><div><h1 class="h-page">${esc(t?.name || opts.topic)}</h1>${t?.description ? `<p class="muted small" style="margin:0">${esc(t.description)}</p>` : ''}</div>
      <button class="chip" data-act="follow" data-slug="${attr(opts.topic)}" aria-pressed="${following}">${following ? 'Following' : 'Follow topic'}</button></div>`;
  }
  return '';
}

async function feedPage(tab, opts = {}) {
  const sort = opts.sort || (tab === 'board' ? (S.feed?.tab === 'board' ? S.feed.sort : 'hot') : 'hot');
  S.feed = { tab, sort, topic: opts.topic || null, q: opts.q || null, items: [], offset: 0, done: false, loading: false };
  const active = tab === 'topic' ? 'topics' : tab;
  mount(`${feedHead(tab, { ...opts, sort })}<div id="feed" class="v-${currentView()} ${currentView() !== 'cards' ? 'col' : ''}">${'<div class="skel"></div>'.repeat(4)}</div><div class="load-more" id="more"></div>`, active);
  await loadMore(true);
}

async function loadMore(first = false) {
  const F = S.feed; if (!F || F.loading || F.done) return;
  F.loading = true;
  const more = $('#more'); if (more && !first) more.innerHTML = '<span class="muted">Loading…</span>';
  try {
    const rows = await api.feed({ tab: F.tab, sort: F.sort, topic: F.topic, q: F.q, offset: F.offset, limit: 24 });
    if (S.feed !== F) return;
    F.items.push(...rows); F.offset += rows.length; F.done = rows.length < 24;
    renderFeedList();
  } catch (e) { fail(e); $('#feed') && ($('#feed').innerHTML = `<div class="empty"><p>${esc(e.message)}</p><button class="btn" data-act="retry">Try again</button></div>`); }
  finally { F.loading = false; }
}

function renderFeedList() {
  const F = S.feed; const el = $('#feed'); if (!el) return;
  const view = currentView();
  el.className = `v-${view} ${view !== 'cards' ? 'col' : ''}`;
  if (!F.items.length) {
    el.className = 'col';
    const msg = {
      feed: ['Nothing here yet', 'New stories arrive every few minutes once the news collector is running. You can also widen your languages or topics.', '<a class="btn primary" href="#/me">Edit filters</a> <a class="btn" href="#/board">See the Riot Board</a>'],
      fresh: ['No fresh voices yet', 'Be the first. Share something you saw, with a source if you have one.', '<a class="btn primary" href="#/post">Write a post</a>'],
      topic: ['No stories in this topic yet', 'Check back soon, or post something yourself.', '<a class="btn primary" href="#/post">Write a post</a>'],
      search: ['No matches', 'Try a shorter word or another spelling.', ''],
    }[F.tab] || ['Nothing here yet', '', ''];
    el.innerHTML = `<div class="empty"><h2 class="h-page">${msg[0]}</h2><p class="muted">${msg[1]}</p><div class="row" style="justify-content:center">${msg[2]}</div></div>`;
  } else {
    el.innerHTML = F.items.map((it) => storyHTML(it, view)).join('');
  }
  const more = $('#more');
  if (more) more.innerHTML = F.done || !F.items.length ? '' : '<button class="btn" data-act="more">Load more</button>';
}

function patchStory(it) {
  if (S.feed) { const i = S.feed.items.findIndex((x) => x.id === it.id); if (i >= 0) S.feed.items[i] = { ...S.feed.items[i], ...it }; }
  $$(`[data-story="${it.id}"]`).forEach((el) => {
    const fresh = S.feed?.items.find((x) => x.id === it.id) || it;
    el.outerHTML = storyHTML(fresh, currentView());
  });
}

function searchPage(q) {
  mount(`<div class="col"><form id="search-form" class="row" role="search" style="margin-bottom:18px">
    <label class="sr-only" for="q">Search stories</label>
    <input class="input" id="q" name="q" type="search" placeholder="Search stories and posts" value="${attr(q)}" style="flex:1" autofocus>
    <button class="btn primary">Search</button></form></div><div id="feed" class="col"></div><div class="load-more" id="more"></div>`, 'search');
  if (q) { S.feed = { tab: 'search', sort: 'hot', q, items: [], offset: 0, done: false }; loadMore(true); }
  else $('#feed').innerHTML = '<p class="muted">Search headlines, summaries and member posts in every language.</p>';
}

// ---------------------------------------------------------------- story sheet
async function openSheet(id) {
  S.sheetOpen = true;
  let scrim = $('#sheet-root');
  if (!scrim) {
    S.lastFocus = document.activeElement;
    scrim = document.createElement('div');
    scrim.id = 'sheet-root'; scrim.className = 'scrim';
    scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Story" tabindex="-1"><div class="grabber" aria-hidden="true"></div><div id="sheet-body">${'<div class="skel"></div>'.repeat(2)}</div></div>`;
    document.body.appendChild(scrim);
    document.body.style.overflow = 'hidden';
    scrim.addEventListener('click', (e) => { if (e.target === scrim) closeSheetNav(); });
    $('.sheet', scrim).focus();
  }
  try {
    const [it, cm] = await Promise.all([api.item(id), api.comments(id)]);
    if (!S.sheetOpen) return;
    if (!it) { $('#sheet-body').innerHTML = '<div class="empty"><h2 class="h-page">Story not found</h2><p class="muted">It may have been removed.</p></div>'; return; }
    S.sheetItem = it; S.sheetComments = cm; S.replyTo = null;
    renderSheet();
  } catch (e) { fail(e); }
}

function renderSheet() {
  const it = S.sheetItem; const cm = S.sheetComments || [];
  const img = safeUrl(it.image_url); const vid = safeUrl(it.video_url); const url = safeUrl(it.url);
  const mine = it.author_id && it.author_id === S.profile?.id;
  const tops = cm.filter((c) => !c.parent_id);
  const cmt = (c) => `<div class="cmt" id="c${c.id}"><span class="avatar sm" aria-hidden="true">${esc((c.profiles?.handle || '?')[0].toUpperCase())}</span><div>
      <div class="c-meta"><b style="color:var(--ink)">@${esc(c.profiles?.handle || 'member')}</b><span>${ago(c.created_at)}</span>
        ${!c.parent_id ? `<button data-act="reply" data-cid="${c.id}" data-h="${attr(c.profiles?.handle || '')}">Reply</button>` : ''}
        ${c.user_id === S.profile?.id || isStaff() ? `<button data-act="del-comment" data-cid="${c.id}">Delete</button>` : ''}</div>
      <div class="c-body">${esc(c.body)}</div></div></div>`;
  $('#sheet-body').innerHTML = `
    <button class="icon-btn sheet-close" data-act="close-sheet" aria-label="Close">${I.x}</button>
    ${badges(it, { status: true })}
    <h1>${esc(it.title)}</h1>
    <div class="meta"><span>${it.kind === 'user' ? `@${esc(it.author_handle)}` : esc(it.source_name || host(url))}</span><span>${ago(it.published_at)}</span>
      ${(it.topics || []).map((t) => `<a href="#/topic/${attr(t)}">${esc(topicName(t))}</a>`).join('')}</div>
    ${vid ? `<div class="media"><video src="${attr(vid)}" controls playsinline preload="metadata"></video></div>` : img ? `<div class="media"><img src="${attr(img)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></div>` : ''}
    ${it.summary ? `<p class="body-text">${esc(it.summary)}</p>` : ''}
    ${it.body ? `<div class="body-text">${esc(it.body)}</div>` : ''}
    ${url ? `<p style="margin:16px 0 0"><a class="btn primary block" href="${attr(url)}" target="_blank" rel="noopener nofollow ugc">${it.kind === 'user' ? 'Open the linked source' : `Read at ${esc(it.source_name || host(url))}`} ${I.ext}</a></p>` : ''}
    ${it.mod_note && (mine || isStaff()) ? `<p class="note" style="margin-top:14px">${esc(it.mod_note)}</p>` : ''}
    ${it.status === 'pending' && mine ? '<p class="note" style="margin-top:14px">Your post is waiting for review. Your first 3 posts are checked before they go live.</p>' : ''}
    <div class="actions">
      <button class="act up" data-act="vote" data-id="${it.id}" data-v="1" aria-pressed="${it.my_vote === 1}">${I.up}<span>${n(it.up_count)}</span></button>
      <button class="act down" data-act="vote" data-id="${it.id}" data-v="-1" aria-pressed="${it.my_vote === -1}" aria-label="Downvote">${I.down}<span>${n(it.down_count)}</span></button>
      <button class="act src" data-act="needs-source" data-id="${it.id}" aria-pressed="${it.my_needs_source}">${I.src}<span>Needs a source${it.needs_source_count ? ` · ${n(it.needs_source_count)}` : ''}</span></button>
      <button class="act" data-act="flag" data-id="${it.id}">${I.flag}<span>Flag</span></button>
      <button class="act" data-act="share" data-id="${it.id}">${I.share}<span>Share</span></button>
    </div>
    <a class="upsell" href="#/premium"><span><b>Compare coverage</b><br><span class="muted small">See how outlets in other languages report this story</span></span><span class="plus">Plus</span></a>
    ${isStaff() ? `<div class="mod-box"><b>Moderation</b>${it.ai_verdict ? `<p class="small muted" style="margin:6px 0">AI check: ${esc(it.ai_verdict)}${it.ai_reason ? `, ${esc(it.ai_reason)}` : ''}</p>` : ''}
      <div class="row" style="margin-top:8px">${it.status !== 'published' ? `<button class="btn small" data-act="mod" data-id="${it.id}" data-a="${it.status === 'pending' ? 'approve' : 'restore'}">${it.status === 'pending' ? 'Approve' : 'Restore'}</button>` : `<button class="btn small danger" data-act="mod" data-id="${it.id}" data-a="hide">Hide</button>`}
      ${it.status === 'pending' ? `<button class="btn small danger" data-act="mod" data-id="${it.id}" data-a="reject">Reject</button>` : ''}</div></div>` : ''}
    ${mine ? `<p><button class="btn small danger" data-act="del-item" data-id="${it.id}">Delete my post</button></p>` : ''}
    <section class="comments" aria-label="Comments">
      <h2>${cm.length} comment${cm.length === 1 ? '' : 's'}</h2>
      ${tops.map((c) => `${cmt(c)}<div class="replies">${cm.filter((r) => r.parent_id === c.id).map(cmt).join('')}</div>`).join('')}
      ${it.status === 'published' ? `<form id="cmt-form">
        <div class="reply-to ${S.replyTo ? '' : 'hidden'}" id="reply-to">Replying to @<span>${esc(S.replyTo?.h || '')}</span><button type="button" class="chip" data-act="cancel-reply" style="min-height:30px">Cancel</button></div>
        <div class="cmt-form"><label class="sr-only" for="cmt">Add a comment</label>
        <textarea class="textarea" id="cmt" maxlength="2000" placeholder="Add to the conversation. Keep it civil, back claims with sources." required></textarea>
        <button class="btn primary">Send</button></div></form>` : ''}
    </section>`;
}

function closeSheet() {
  const s = $('#sheet-root'); if (!s) { S.sheetOpen = false; return; }
  s.remove(); document.body.style.overflow = ''; S.sheetOpen = false; S.sheetItem = null;
  if (S.lastFocus && document.contains(S.lastFocus)) S.lastFocus.focus();
}
function closeSheetNav() {
  if (S.sheetViaClick) { S.sheetViaClick = false; history.back(); }
  else go(S.bgKey || '#/');
}

function flagDialog(id) {
  const pop = document.createElement('div');
  pop.className = 'pop';
  pop.innerHTML = `<form class="panel" id="flag-form" role="dialog" aria-modal="true" aria-labelledby="flag-h">
    <h2 class="h-sec" id="flag-h">What's wrong with this?</h2>
    <p class="muted small" style="margin:0">Flags go to our moderators. Five flags hide a member post until someone reviews it.</p>
    <div class="radio-list">${Object.entries(FLAG_REASONS).map(([k, v], i) => `<label><input type="radio" name="reason" value="${k}" ${i === 0 ? 'required' : ''}> ${v}</label>`).join('')}</div>
    <label class="field"><span>Anything else? (optional)</span><textarea class="textarea" name="note" maxlength="500" style="min-height:80px"></textarea></label>
    <div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-act="close-pop">Cancel</button><button class="btn primary">Send flag</button></div>
  </form>`;
  document.body.appendChild(pop);
  $('input', pop).focus();
  pop.addEventListener('click', (e) => { if (e.target === pop) pop.remove(); });
  $('#flag-form', pop).addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try { await api.flag(id, fd.get('reason'), fd.get('note')); pop.remove(); toast('Flag sent. Thanks for keeping Sour Riot honest.'); }
    catch (err) { fail(err); }
  });
}

// ---------------------------------------------------------------- topics
function topicsPage() {
  const p = S.profile;
  mount(`<h1 class="h-page">Topics</h1><p class="lead">Follow topics to shape My Feed. Open one to see everything in it.</p>
    <div class="topic-grid">${S.topics.map((t) => `<div class="topic-card"><a class="cover-link" href="#/topic/${attr(t.slug)}" aria-label="Open ${attr(t.name)}"></a>
      <h3>${esc(t.name)}</h3>${t.description ? `<p class="muted small" style="margin:0">${esc(t.description)}</p>` : ''}
      <button class="chip" data-act="follow" data-slug="${attr(t.slug)}" aria-pressed="${p.topics.includes(t.slug)}">${p.topics.includes(t.slug) ? 'Following' : 'Follow'}</button></div>`).join('')}</div>
    <div class="panel col" style="margin-top:28px"><h2 class="h-sec">Missing a topic?</h2>
      <p class="muted small" style="margin-top:0">Suggest a keyword. If enough people care about it, it becomes a topic of its own.</p>
      <form id="propose-form" class="stack"><label class="field" style="margin:0"><span>Keyword or topic</span><input class="input" name="keyword" required minlength="2" maxlength="40" placeholder="e.g. Namma Metro"></label>
      <label class="field" style="margin:0"><span>Why it matters (optional)</span><input class="input" name="note" maxlength="200"></label>
      <button class="btn primary">Suggest topic</button></form></div>`, 'topics');
}

async function toggleFollow(slug) {
  const p = S.profile;
  const topics = p.topics.includes(slug) ? p.topics.filter((t) => t !== slug) : [...p.topics, slug];
  try { S.profile = { ...p, ...(await api.updateProfile({ topics })) }; $$(`[data-act="follow"][data-slug="${CSS.escape(slug)}"]`).forEach((b) => { const on = S.profile.topics.includes(slug); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Following' : (b.closest('.feed-head') ? 'Follow topic' : 'Follow'); }); }
  catch (e) { fail(e); }
}

// ---------------------------------------------------------------- composer
function composePage() {
  if (!S.compose) S.compose = { type: 'link', file: null, preview: null, isVideo: false };
  const C = S.compose; const p = S.profile;
  const canVideo = trusted();
  const left = Math.max(0, 3 - (p.approved_posts || 0));
  mount(`<div class="col"><h1 class="h-page">New post</h1>
    ${left > 0 ? `<p class="note">Your first 3 posts are checked by a moderator before they go live (${left} to go). Posts with a source get approved faster.</p>` : ''}
    <div class="type-tabs" role="group" aria-label="Post type" style="margin-top:16px">
      ${[['link', 'Link'], ['text', 'Short post'], ['long', 'Long read'], ['media', 'Photo or video']].map(([k, l]) => `<button type="button" data-act="ptype" data-v="${k}" aria-pressed="${C.type === k}">${l}</button>`).join('')}
    </div>
    <form id="post-form" novalidate>
      <label class="field"><span>Headline</span><input class="input" name="title" required minlength="5" maxlength="200" placeholder="Say what happened, plainly"></label>
      ${C.type === 'link' ? '<label class="field"><span>Source link</span><input class="input" name="url" type="url" required placeholder="https://"><small>Link to the article, document or post you are sharing.</small></label>' : ''}
      ${C.type === 'media' ? `<div class="field"><span>Photo${canVideo ? ' or short video' : ''}</span>
        <label class="drop ${C.preview ? 'has' : ''}" for="file">${C.preview ? (C.isVideo ? `<video src="${attr(C.preview)}" controls playsinline></video>` : `<img src="${attr(C.preview)}" alt="Your photo">`) : `Choose a photo${canVideo ? ' or a video up to 90 seconds' : ''} (max 50 MB)`}</label>
        <input class="sr-only" id="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif${canVideo ? ',video/mp4,video/webm,video/quicktime' : ''}">
        ${canVideo ? '' : '<small>Video unlocks after 3 approved posts and a week on Sour Riot.</small>'}</div>
        <label class="field"><span>Source link (optional)</span><input class="input" name="url" type="url" placeholder="https://"></label>` : ''}
      ${C.type === 'text' ? '<label class="field"><span>Source link (optional)</span><input class="input" name="url" type="url" placeholder="https://"></label>' : ''}
      ${C.type === 'text' || C.type === 'media' ? '<label class="field"><span>Details</span><textarea class="textarea" name="body" maxlength="1000" placeholder="What did you see? When and where?"></textarea></label>' : ''}
      ${C.type === 'long' ? '<label class="field"><span>Your piece</span><textarea class="textarea" name="body" required minlength="200" maxlength="20000" style="min-height:320px" placeholder="Write it out. Link your sources inline."></textarea><small>At least 200 characters.</small></label><label class="field"><span>Source link (optional)</span><input class="input" name="url" type="url" placeholder="https://"></label>' : ''}
      ${C.type === 'link' ? '<label class="field"><span>Your take (optional)</span><textarea class="textarea" name="body" maxlength="1000" placeholder="Why does this matter?"></textarea></label>' : ''}
      <fieldset class="field" style="border:0;padding:0;margin:0 0 16px"><legend style="font-weight:600;font-size:14px;margin-bottom:8px">What kind of post is it?</legend>
        <div class="chips">${Object.entries(POST_LABELS).map(([k, v]) => `<label class="chip"><input type="radio" name="label" value="${k}" ${k === (C.type === 'link' ? 'news' : 'opinion') ? 'checked' : ''} style="accent-color:var(--purple)"> ${v}</label>`).join('')}</div>
        <small class="muted">News needs a source link, photo or video.</small></fieldset>
      <fieldset class="field" style="border:0;padding:0;margin:0 0 16px"><legend style="font-weight:600;font-size:14px;margin-bottom:8px">Topics (1 to 3)</legend>
        <div class="chips">${S.topics.map((t) => `<label class="chip"><input type="checkbox" name="topics" value="${attr(t.slug)}" style="accent-color:var(--purple)"> ${esc(t.name)}</label>`).join('')}</div></fieldset>
      <label class="field"><span>Language</span><select class="select" name="lang">${Object.entries(LANG_EN).map(([k, v]) => `<option value="${k}" ${p.langs[0] === k ? 'selected' : ''}>${v} · ${LANGS[k]}</option>`).join('')}</select></label>
      <p class="muted small">By posting you agree to the <a href="#/legal/guidelines">community guidelines</a>. Everything you post is labelled as a member post and marked unverified unless your account is verified.</p>
      <div class="row"><button class="btn primary" id="post-btn">Publish</button><a class="btn" href="#/">Cancel</a></div>
      <p class="err-text" id="post-err" role="alert"></p>
    </form></div>`, 'post');
}

async function submitPost(form) {
  const C = S.compose; const fd = new FormData(form); const err = $('#post-err');
  const title = (fd.get('title') || '').trim(); const url = (fd.get('url') || '').trim(); const body = (fd.get('body') || '').trim();
  const label = fd.get('label'); const topics = fd.getAll('topics'); const lang = fd.get('lang');
  const problems = [];
  if (title.length < 5) problems.push('Write a headline of at least 5 characters.');
  if (C.type === 'link' && !/^https?:\/\/\S+\.\S+/.test(url)) problems.push('Add a full source link starting with https://');
  if (url && !/^https?:\/\//.test(url)) problems.push('Links must start with https://');
  if (C.type === 'long' && body.length < 200) problems.push('Long reads need at least 200 characters.');
  if (C.type === 'media' && !C.file) problems.push('Choose a photo or video.');
  if (!topics.length || topics.length > 3) problems.push('Pick 1 to 3 topics.');
  if (label === 'news' && !url && !C.file) problems.push('News posts need a source link, photo or video.');
  if (problems.length) { err.textContent = problems.join(' '); return; }
  err.textContent = '';
  const btn = $('#post-btn'); btn.disabled = true; btn.textContent = C.file ? 'Uploading…' : 'Publishing…';
  try {
    let media = null;
    if (C.file) media = await api.upload(C.file);
    const row = await api.createPost({ title, url: url || null, body: body || null, label, topics, lang, post_type: C.type,
      image_url: media && !C.isVideo ? media : null, video_url: media && C.isVideo ? media : null });
    S.compose = null;
    toast(row.status === 'pending' ? 'Sent for review. You will see it in your profile meanwhile.' : 'Published');
    go(row.status === 'pending' ? '#/me' : `#/item/${row.id}`);
  } catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = 'Publish'; }
}

async function pickFile(input) {
  const f = input.files?.[0]; if (!f) return;
  const C = S.compose;
  if (f.size > 50 * 1024 * 1024) return toast('That file is over 50 MB. Choose a smaller one.', true);
  const isVideo = f.type.startsWith('video/');
  if (isVideo && !trusted()) return toast('Video unlocks after 3 approved posts and a week on Sour Riot.', true);
  const preview = URL.createObjectURL(f);
  if (isVideo) {
    const dur = await new Promise((res) => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => res(v.duration); v.onerror = () => res(0); v.src = preview; });
    if (dur > 90) return toast('Videos can be up to 90 seconds long.', true);
  }
  Object.assign(C, { file: f, preview, isVideo });
  rerenderCompose();
}

function rerenderCompose() {
  const form = $('#post-form');
  const keep = form ? [...new FormData(form).entries()].filter(([k]) => k !== 'topics' && k !== 'label') : [];
  const keepTopics = form ? new FormData(form).getAll('topics') : [];
  const keepLabel = form ? new FormData(form).get('label') : null;
  composePage();
  const nf = $('#post-form');
  for (const [k, v] of keep) { const el = nf.elements[k]; if (el && 'value' in el) el.value = v; }
  keepTopics.forEach((t) => { const el = nf.querySelector(`[name="topics"][value="${CSS.escape(t)}"]`); if (el) el.checked = true; });
  if (keepLabel) { const el = nf.querySelector(`[name="label"][value="${CSS.escape(keepLabel)}"]`); if (el) el.checked = true; }
}

// ---------------------------------------------------------------- profile + settings
function tagChips(key) {
  const arr = S.edit[key];
  return `<div class="chips" id="tags-${key}">${arr.map((k, i) => `<button type="button" class="chip" data-act="tag-del" data-key="${key}" data-i="${i}" aria-label="Remove ${attr(k)}">${esc(k)} <span class="x" aria-hidden="true">✕</span></button>`).join('') || '<span class="muted small">None yet</span>'}</div>`;
}
function tagEditor(key, label, hint, ph) {
  return `<div class="field"><span>${label}</span>${tagChips(key)}
    <div class="row"><label class="sr-only" for="tag-${key}">Add to ${attr(label)}</label><input class="input" id="tag-${key}" maxlength="40" placeholder="${attr(ph)}" style="flex:1" data-tag-input="${key}"><button type="button" class="btn small" data-act="tag-add" data-key="${key}">Add</button></div>
    <small>${hint}</small></div>`;
}
function langPicker(sel) {
  return `<div class="chips">${Object.keys(LANGS).map((k) => `<button type="button" class="chip" data-act="pick-lang" data-v="${k}" aria-pressed="${sel.includes(k)}">${LANG_EN[k]} · ${LANGS[k]}</button>`).join('')}</div>`;
}
function topicPicker(sel) {
  return `<div class="chips">${S.topics.map((t) => `<button type="button" class="chip" data-act="pick-topic" data-v="${attr(t.slug)}" aria-pressed="${sel.includes(t.slug)}">${esc(t.name)}</button>`).join('')}</div>`;
}

async function mePage() {
  const p = S.profile;
  S.edit = { langs: [...p.langs], topics: [...p.topics], keywords: [...p.keywords], blocked: [...p.blocked], feed_view: p.feed_view };
  const daysLeft = Math.max(0, 7 - Math.floor((Date.now() - Date.parse(p.created_at)) / 86400e3));
  mount(`<div class="col">
    <div class="prof-head"><span class="avatar" aria-hidden="true">${esc((p.handle || '?')[0].toUpperCase())}</span>
      <div><h1 class="h-page" style="margin:0">@${esc(p.handle)}</h1><div class="badges" style="margin-top:6px">
        ${p.is_verified ? '<span class="badge b-verified">Verified</span>' : ''}${p.role !== 'user' ? `<span class="badge b-outlet">${p.role === 'admin' ? 'Admin' : 'Moderator'}</span>` : ''}
        ${trusted() ? '<span class="badge b-user">Trusted: video unlocked</span>' : ''}</div></div></div>
    <div class="stat-row"><div class="stat"><b>${p.approved_posts}</b><span>Approved posts</span></div>
      <div class="stat"><b>${p.credits}</b><span>Riot Credits</span></div>
      ${!trusted() ? `<div class="stat"><b>${Math.max(0, 3 - p.approved_posts)} · ${daysLeft}d</b><span>Posts and days until video</span></div>` : ''}</div>

    <h2 class="h-sec" style="margin-top:28px">Your posts</h2>
    <div class="panel" id="my-posts"><div class="skel" style="height:60px"></div></div>

    <h2 class="h-sec" style="margin-top:28px">Feed settings</h2>
    <form id="settings-form" class="panel">
      <label class="field"><span>Display name</span><input class="input" name="display_name" maxlength="40" value="${attr(p.display_name || '')}"></label>
      <label class="field"><span>Bio</span><input class="input" name="bio" maxlength="200" value="${attr(p.bio || '')}"></label>
      <div class="field"><span>Languages you read</span>${langPicker(S.edit.langs)}</div>
      <div class="field"><span>Topics</span>${topicPicker(S.edit.topics)}</div>
      ${tagEditor('keywords', 'Keywords', 'Stories mentioning these words rise to the top of My Feed.', 'e.g. Namma Metro')}
      ${tagEditor('blocked', 'Muted words', 'Stories mentioning these never show up for you.', 'e.g. a celebrity you are tired of')}
      <div class="field"><span>Default view</span><div class="seg" role="group">${['lite', 'cards', 'stream'].map((v) => `<button type="button" data-act="pick-view" data-v="${v}" aria-pressed="${S.edit.feed_view === v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></div>
      <button class="btn primary">Save settings</button>
    </form>
    <div class="row" style="margin-top:24px"><a class="btn" href="#/premium">Premium and Riot Credits</a><button class="btn danger" data-act="signout">Sign out</button></div>
    <p class="muted small" style="margin-top:12px">Signed in as ${esc(p.email || '')}</p>
  </div>`, 'me');
  try {
    const mine = await api.feed({ tab: 'mine', limit: 50 });
    $('#my-posts').innerHTML = mine.length ? mine.map((it) => `<div class="list-row"><div class="grow"><a class="t" href="#/item/${it.id}" data-act="open">${esc(it.title)}</a>
      <div class="meta" style="margin-top:4px"><span class="badge b-status-${it.status}">${it.status[0].toUpperCase() + it.status.slice(1)}</span><span>${ago(it.published_at)}</span><span>${n(it.up_count)} up</span><span>${n(it.comment_count)} comments</span></div></div></div>`).join('')
      : '<p class="muted" style="margin:0">You haven\'t posted yet. <a href="#/post">Write your first post</a>.</p>';
  } catch (e) { $('#my-posts').innerHTML = `<p class="err-text">${esc(e.message)}</p>`; }
}

function refreshEditor() {
  // re-render only the picker blocks, keeping typed text
  const keys = ['keywords', 'blocked'];
  keys.forEach((k) => { const box = $(`#tags-${k}`); if (box) box.outerHTML = tagChips(k); });
  $$('[data-act="pick-lang"]').forEach((b) => b.setAttribute('aria-pressed', S.edit.langs.includes(b.dataset.v)));
  $$('[data-act="pick-topic"]').forEach((b) => b.setAttribute('aria-pressed', S.edit.topics.includes(b.dataset.v)));
  $$('[data-act="pick-view"]').forEach((b) => b.setAttribute('aria-pressed', S.edit.feed_view === b.dataset.v));
}

function addTag(key) {
  const inp = $(`#tag-${key}`); if (!inp) return;
  const v = inp.value.trim().replace(/\s+/g, ' ');
  if (!v) return;
  if (v.length < 2) return toast('Use at least 2 characters.', true);
  if (S.edit[key].length >= 30) return toast('You can add up to 30.', true);
  if (!S.edit[key].some((x) => x.toLowerCase() === v.toLowerCase())) S.edit[key].push(v);
  inp.value = ''; refreshEditor(); $(`#tag-${key}`)?.focus();
}

// ---------------------------------------------------------------- onboarding
function renderOnboarding() {
  const p = S.profile;
  if (!S.ob) S.ob = { step: 1, handle: p.handle || '', display_name: p.display_name || '', langs: [...(p.langs || ['en'])], topics: [...(p.topics || [])], keywords: [...(p.keywords || [])], blocked: [...(p.blocked || [])], feed_view: p.feed_view || 'cards' };
  S.edit = S.ob;
  const O = S.ob;
  const body = {
    1: `<h1 class="h-page">Pick your handle</h1><p class="muted">This is how people see you. Everyone gets the same reach here, big or small.</p>
       <label class="field"><span>Handle</span><input class="input" id="ob-handle" maxlength="20" value="${attr(O.handle)}" placeholder="e.g. sar_riot" autocomplete="username"><small>3 to 20 lowercase letters, numbers or _</small></label>
       <label class="field"><span>Display name</span><input class="input" id="ob-name" maxlength="40" value="${attr(O.display_name)}"></label>`,
    2: `<h1 class="h-page">What do you read in?</h1><p class="muted">Pick every language you want stories in.</p>${langPicker(O.langs)}`,
    3: `<h1 class="h-page">What should we look for?</h1><p class="muted">Follow topics, add your own keywords, and mute what you never want to see. You can change all of this later.</p>
       <div class="field"><span>Topics</span>${topicPicker(O.topics)}</div>
       ${tagEditor('keywords', 'Keywords', 'Stories mentioning these rise to the top.', 'e.g. Bengaluru traffic')}
       ${tagEditor('blocked', 'Muted words', 'Stories mentioning these never show up.', 'e.g. a word you are tired of')}`,
    4: `<h1 class="h-page">How do you like it?</h1><p class="muted">Switch any time with the toggle at the top of your feed.</p>
       <div class="radio-list">${[['lite', 'Lite', 'Headlines only, fast to scan'], ['cards', 'Cards', 'A grid with pictures'], ['stream', 'Stream', 'Posts in a single column, like a timeline']].map(([v, t, d]) => `<label><input type="radio" name="ob-view" value="${v}" ${O.feed_view === v ? 'checked' : ''}><span><b>${t}</b><br><span class="muted small">${d}</span></span></label>`).join('')}</div>`,
  }[O.step];
  $('#app').innerHTML = `${DEMO ? '<div class="demo-banner">Demo mode with sample data.</div>' : ''}
    <header class="topbar"><div class="wrap"><div class="topbar-row"><span class="wordmark">SOUR RIOT</span></div></div></header>
    <main class="wrap"><div class="col" style="max-width:600px">
      <div class="steps" aria-label="Step ${O.step} of 4">${[1, 2, 3, 4].map((i) => `<i class="${i <= O.step ? 'on' : ''}"></i>`).join('')}</div>
      <form id="ob-form">${body}<p class="err-text" id="ob-err" role="alert"></p>
      <div class="row" style="margin-top:20px">${O.step > 1 ? '<button type="button" class="btn" data-act="ob-back">Back</button>' : ''}<button class="btn primary">${O.step === 4 ? 'Start reading' : 'Continue'}</button></div></form>
    </div></main>`;
  $('#ob-form input:not([type=radio])')?.focus();
}

async function obNext() {
  const O = S.ob; const err = $('#ob-err');
  if (O.step === 1) {
    const h = $('#ob-handle').value.trim().toLowerCase();
    O.display_name = $('#ob-name').value.trim();
    if (!/^[a-z0-9_]{3,20}$/.test(h)) { err.textContent = 'Handles use 3 to 20 lowercase letters, numbers or _.'; return; }
    if (h !== S.profile.handle) {
      try { if (await api.handleTaken(h)) { err.textContent = 'That handle is taken. Try another.'; return; } } catch (e) { err.textContent = e.message; return; }
    }
    O.handle = h;
  }
  if (O.step === 2 && !O.langs.length) { err.textContent = 'Pick at least one language.'; return; }
  if (O.step === 4) {
    O.feed_view = new FormData($('#ob-form')).get('ob-view') || 'cards';
    try {
      S.profile = { ...S.profile, ...(await api.updateProfile({ handle: O.handle, display_name: O.display_name || null, langs: O.langs, topics: O.topics, keywords: O.keywords, blocked: O.blocked, feed_view: O.feed_view, onboarded: true })) };
      S.ob = null; S.view = null; localStorage.removeItem('sr_view');
      toast(`Welcome, @${S.profile.handle}`);
      return go('#/');
    } catch (e) { err.textContent = e.message; return; }
  }
  O.step++; renderOnboarding();
}

// ---------------------------------------------------------------- login
function renderLogin(stage = 'email', email = '') {
  $('#app').innerHTML = `${DEMO ? '<div class="demo-banner">Demo mode: any email and the code 123456 will sign you in.</div>' : ''}
  <div class="login">
    <section class="login-hero">
      <span class="wordmark">SOUR<br>RIOT</span>
      <p>The news you choose, in the languages you read. Every source labelled, every voice counted the same.</p>
    </section>
    <section class="login-card panel">
      <h1 class="h-sec" style="font-size:24px">${stage === 'code' ? 'Check your email' : 'Sign in or join'}</h1>
      ${stage === 'email' ? `
        <button class="btn block" data-act="google">${'<span style="width:20px;height:20px;display:inline-block">' + I.google + '</span>'} Continue with Google</button>
        <div class="or">or use your email</div>
        <form id="email-form"><label class="field"><span>Email</span><input class="input" type="email" name="email" required autocomplete="email" value="${attr(email)}"></label>
        <button class="btn primary block">Email me a sign-in code</button></form>`
      : `<p class="muted">We sent a 6-digit code to <b>${esc(email)}</b>. You can also tap the link in that email.</p>
        <form id="code-form" data-email="${attr(email)}"><label class="field"><span>Code</span><input class="input" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required style="font-size:22px;letter-spacing:.3em"></label>
        <button class="btn primary block">Sign in</button></form>
        <p class="small"><button class="chip" data-act="login-back" style="min-height:34px">Use a different email</button></p>`}
      <p class="err-text" id="login-err" role="alert"></p>
      <div class="foot-links"><a href="#/legal/terms">Terms</a><a href="#/legal/privacy">Privacy</a><a href="#/legal/guidelines">Guidelines</a><a href="#/grievance">Grievance officer</a></div>
    </section>
  </div>`;
  $('#login-err') && ($('.login-card input') || $('.login-card button')).focus();
}

// ---------------------------------------------------------------- admin
async function adminPage() {
  const tabs = [['queue', 'Waiting for review'], ['flags', 'Flagged and hidden'], ['sources', 'Sources'], ['users', 'Members'], ['topics', 'Topic ideas'], ['grievances', 'Grievances']];
  const T = S.adminTab;
  mount(`<h1 class="h-page">Moderation</h1>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button class="tab" role="tab" data-act="admin-tab" data-v="${k}" aria-selected="${T === k}" ${T === k ? 'aria-current="page"' : ''}>${l}</button>`).join('')}</div>
    <div id="admin-body" class="panel"><div class="skel"></div></div>`, 'admin');
  const box = $('#admin-body');
  try {
    if (T === 'queue') {
      const q = await api.queue();
      box.innerHTML = q.length ? q.map((it) => `<div class="list-row"><div class="grow">${badges(it)}<div class="t" style="margin-top:6px">${esc(it.title)}</div>
        ${it.body ? `<p class="small muted" style="margin:4px 0">${esc(it.body.slice(0, 300))}</p>` : ''}${it.url ? `<a class="small" href="${attr(safeUrl(it.url))}" target="_blank" rel="noopener nofollow">${esc(host(it.url))}</a>` : ''}
        <div class="meta" style="margin-top:6px"><span>@${esc(it.author_handle)}</span><span>${ago(it.published_at)}</span>${it.ai_verdict ? `<span>AI: ${esc(it.ai_verdict)}${it.ai_reason ? `, ${esc(it.ai_reason)}` : ''}</span>` : '<span>AI: not checked</span>'}</div></div>
        <div class="row"><a class="btn small" href="#/item/${it.id}" data-act="open">Open</a><button class="btn small" data-act="mod" data-id="${it.id}" data-a="approve">Approve</button><button class="btn small danger" data-act="mod" data-id="${it.id}" data-a="reject">Reject</button></div></div>`).join('')
        : '<p class="muted" style="margin:0">Nothing waiting. New members\' first 3 posts land here.</p>';
    }
    if (T === 'flags') {
      const f = await api.flagged();
      box.innerHTML = f.length ? f.map((it) => `<div class="list-row"><div class="grow">${badges(it, { status: true })}<div class="t" style="margin-top:6px">${esc(it.title)}</div>
        <div class="meta" style="margin-top:6px"><span>${who(it)}</span><span>${it.flag_count} open flag${it.flag_count === 1 ? '' : 's'}</span></div>
        ${it.flags.map((x) => `<p class="small muted" style="margin:4px 0">${esc(FLAG_REASONS[x.reason] || x.reason)}${x.note ? `: ${esc(x.note)}` : ''}${x.ai_verdict ? ` <i>(AI: ${esc(x.ai_verdict)})</i>` : ''}</p>`).join('')}
        ${it.mod_note ? `<p class="small" style="margin:4px 0">${esc(it.mod_note)}</p>` : ''}</div>
        <div class="row"><a class="btn small" href="#/item/${it.id}" data-act="open">Open</a>${it.status === 'published' ? `<button class="btn small" data-act="mod" data-id="${it.id}" data-a="restore">Keep</button><button class="btn small danger" data-act="mod" data-id="${it.id}" data-a="hide">Hide</button>` : `<button class="btn small" data-act="mod" data-id="${it.id}" data-a="restore">Restore</button>`}</div></div>`).join('')
        : '<p class="muted" style="margin:0">No open flags.</p>';
    }
    if (T === 'sources') {
      const s = await api.sources();
      box.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Source</th><th>Type</th><th>Lang</th><th>Health</th><th>On</th><th>Verified</th></tr></thead><tbody>
        ${s.map((x) => `<tr><td><b>${esc(x.name)}</b><br><span class="small muted" style="overflow-wrap:anywhere">${esc(x.feed_url)}</span></td><td>${esc(KINDS[x.type] || x.type)}</td><td>${esc(LANG_EN[x.lang] || x.lang)}</td>
          <td>${x.last_ok ? `<span class="ok-text">OK ${ago(x.last_ok)}</span>` : '<span class="muted small">Not fetched yet</span>'}${x.fail_count ? `<br><span class="err-text">${x.fail_count} fails: ${esc((x.last_error || '').slice(0, 80))}</span>` : ''}</td>
          <td><input type="checkbox" aria-label="Active" data-act="src-toggle" data-id="${x.id}" data-f="active" ${x.active ? 'checked' : ''}></td>
          <td><input type="checkbox" aria-label="Verified" data-act="src-toggle" data-id="${x.id}" data-f="verified" ${x.verified ? 'checked' : ''}></td></tr>`).join('')}</tbody></table></div>
        <form id="add-source" style="margin-top:20px"><h2 class="h-sec">Add a source</h2>
          <div class="row"><input class="input" name="name" placeholder="Name" required style="flex:1;min-width:160px"><input class="input" name="feed_url" type="url" placeholder="RSS feed URL" required style="flex:2;min-width:220px"></div>
          <div class="row" style="margin-top:10px"><select class="select" name="type" style="width:auto">${['outlet', 'blog', 'reddit', 'factcheck'].map((k) => `<option value="${k}">${KINDS[k]}</option>`).join('')}</select>
          <select class="select" name="lang" style="width:auto">${Object.entries(LANG_EN).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
          <select class="select" name="default_topic" style="width:auto"><option value="">No default topic</option>${S.topics.map((t) => `<option value="${attr(t.slug)}">${esc(t.name)}</option>`).join('')}</select>
          <button class="btn primary">Add source</button></div></form>`;
    }
    if (T === 'users') {
      box.innerHTML = `<form id="user-search" class="row"><input class="input" name="q" placeholder="Search by handle" required style="flex:1"><button class="btn">Search</button></form><div id="user-results" style="margin-top:12px"></div>`;
    }
    if (T === 'topics') {
      const pr = await api.proposals();
      box.innerHTML = pr.length ? pr.map((x) => `<div class="list-row"><div class="grow"><div class="t">${esc(x.keyword)}</div>${x.note ? `<p class="small muted" style="margin:4px 0">${esc(x.note)}</p>` : ''}<span class="small muted">${ago(x.created_at)}</span></div>
        <div class="row"><button class="btn small" data-act="prop" data-id="${x.id}" data-ok="1">Make it a topic</button><button class="btn small danger" data-act="prop" data-id="${x.id}" data-ok="0">Decline</button></div></div>`).join('')
        : '<p class="muted" style="margin:0">No topic suggestions waiting.</p>';
    }
    if (T === 'grievances') {
      const g = await api.grievances();
      box.innerHTML = `<p class="note" style="margin-top:0">India's IT Rules expect complaints to be acknowledged quickly and resolved within set deadlines. Check these daily.</p>` + (g.length ? g.map((x) => `<div class="list-row"><div class="grow"><div class="t">${esc(x.category)} · ${esc(x.name)} (${esc(x.email)})</div>
        ${x.content_url ? `<p class="small" style="margin:4px 0;overflow-wrap:anywhere">${esc(x.content_url)}</p>` : ''}<p class="small muted" style="margin:4px 0">${esc(x.details)}</p><span class="small muted">${new Date(x.created_at).toLocaleString('en-IN')}</span></div>
        <select class="select" style="width:auto" data-act="griev" data-id="${x.id}">${['open', 'in_progress', 'closed'].map((s) => `<option value="${s}" ${x.status === s ? 'selected' : ''}>${s.replace('_', ' ')}</option>`).join('')}</select></div>`).join('') : '<p class="muted">No grievances.</p>');
    }
  } catch (e) { box.innerHTML = `<p class="err-text">${esc(e.message)}</p>`; }
}

// ---------------------------------------------------------------- premium
function premiumPage() {
  mount(`<div style="max-width:900px;margin:0 auto">
    <h1 class="h-display">Go further</h1><p class="lead" style="margin-top:14px">Premium is coming soon. The core of Sour Riot (your feed, voting, posting and the Vedas) stays free, and paying never buys reach.</p>
    <div class="tiers">
      <div class="tier"><h3>Free</h3><p class="muted">Everything you need.</p><ul><li>Personal feed in 8 languages</li><li>Topics, keywords and muted words</li><li>Vote, comment, post and flag</li><li>The full Vedas reader</li></ul></div>
      <div class="tier hot"><h3>Plus</h3><p class="muted">For people who follow a story closely.</p><ul><li>Track a story with instant keyword alerts</li><li>Compare coverage across languages</li><li>Daily digest by email</li><li>Saved collections and Vedas study lists</li></ul></div>
      <div class="tier"><h3>Pro</h3><p class="muted">For researchers and writers.</p><ul><li>Everything in Plus</li><li>AI audio digest of your feed</li><li>More keywords and alerts</li><li>Reading without ads</li></ul></div>
    </div>
    <div class="panel" style="margin-top:22px"><h2 class="h-sec">Riot Credits</h2>
      <p class="muted" style="margin-top:0">Credits unlock one-off extras, like an audio digest or a coverage comparison for a single story, without a subscription.</p>
      <ul><li>Earn them when your posts are approved and your flags turn out to be right</li><li>Keep a daily reading streak</li><li>Watch a short sponsored video (once ads start)</li><li>Or buy a pack</li></ul>
      <p class="muted small">You have ${S.profile?.credits || 0} credits.</p></div>
    <p style="margin-top:22px"><button class="btn primary" data-act="notify">Tell me when Premium opens</button></p></div>`, 'premium');
}

// ---------------------------------------------------------------- vedas
function vedasHome() {
  const mode = S.vedaMode;
  const body = mode === 'veda'
    ? `<div class="veda-grid">${VEDAS.map((v) => `<a class="veda-card" href="#/vedas/${v.id}"><div class="deva" lang="sa">${v.deva}</div><div class="body"><h3>${v.name}</h3><p class="muted small" style="margin:0">${esc(v.blurb)}</p></div></a>`).join('')}</div>`
    : THEMES.map((t) => { const hs = HYMNS.filter((h) => h.themes.includes(t.id)); return `<div class="layer"><h3>${t.name}</h3><p class="muted small" style="margin:0 0 6px">${t.about}</p>${hs.map(hymnLink).join('') || '<p class="muted small">Hymns coming soon.</p>'}</div>`; }).join('');
  mount(`<div class="feed-head"><div><h1 class="h-display">The Vedas</h1><p class="lead" style="margin:10px 0 0">Read the hymns verse by verse in Sanskrit, transliteration and English, with every source cited.</p></div>
    <div class="seg" role="group" aria-label="Browse by"><button data-act="veda-mode" data-v="veda" aria-pressed="${mode === 'veda'}">By Veda</button><button data-act="veda-mode" data-v="theme" aria-pressed="${mode === 'theme'}">By theme</button></div></div>
    <div style="margin-top:12px">${body}</div>`, 'vedas');
}
function hymnLink(h) {
  const v = VEDAS.find((x) => x.id === h.veda);
  return `<a class="hymn-link" href="#/vedas/${h.veda}/${encodeURIComponent(h.id)}"><span><b>${esc(h.title)}</b><br><span class="muted small">${v.name} ${esc(h.id.replace(/^(vs|sv|av)-/, ''))} · ${h.verses.length} verse${h.verses.length > 1 ? 's' : ''}</span></span>${I.next.replace('<svg', '<svg width="20" height="20"')}</a>`;
}
function vedaPage(id) {
  const v = VEDAS.find((x) => x.id === id);
  if (!v) return go('#/vedas');
  mount(`<div class="col"><a class="btn small" href="#/vedas">${I.back.replace('<svg', '<svg width="18" height="18"')} All Vedas</a>
    <div style="display:flex;gap:18px;align-items:center;margin:18px 0 8px"><span lang="sa" style="font:600 46px/1.2 var(--f-deva)">${v.deva}</span></div>
    <h1 class="h-display">${v.name}</h1><p class="lead" style="margin-top:12px">${esc(v.blurb)}</p>
    ${v.layers.map((l) => { const hs = HYMNS.filter((h) => h.veda === v.id && l.name === 'Samhita'); return `<div class="layer"><h3>${l.name}</h3><p class="muted small" style="margin:0 0 6px">${esc(l.about)}</p>
      ${l.name === 'Samhita' ? (hs.map(hymnLink).join('') || '<p class="muted small">Hymns coming soon.</p>') : `<div class="chips" style="margin-top:8px">${l.parts.map((p) => `<span class="chip" title="Coming soon">${esc(p)}</span>`).join('')}</div><p class="muted small" style="margin:8px 0 0">Texts for this layer are being added.</p>`}</div>`; }).join('')}</div>`, 'vedas');
}
function hymnPage(vid, hid) {
  const h = HYMNS.find((x) => x.veda === vid && x.id === hid);
  if (!h) return go(`#/vedas/${vid}`);
  const v = VEDAS.find((x) => x.id === vid);
  const L = S.layers; const com = COMMENTARY[h.id] || {};
  mount(`<div class="col">
    <div class="reader-head"><a class="icon-btn" href="#/vedas/${vid}" aria-label="Back to ${v.name}">${I.back}</a><div><div class="muted small">${v.name} ${esc(h.id.replace(/^(vs|sv|av)-/, ''))}${h.deity ? ` · ${esc(h.deity)}` : ''}</div><h1 style="margin:0;font-size:22px">${esc(h.title)}</h1></div></div>
    <div class="chips" role="group" aria-label="Layers to show" style="margin-bottom:14px">
      ${[['sa', 'Sanskrit'], ['tr', 'Transliteration'], ['en', 'English']].map(([k, l]) => `<button class="chip" data-act="layer" data-v="${k}" aria-pressed="${L[k]}">${l}</button>`).join('')}</div>
    <div class="verses" id="verses" tabindex="0" aria-label="Verses, swipe or use the arrows">
      ${h.verses.map((x, i) => `<article class="verse" aria-label="Verse ${i + 1}"><div class="vnum">${i + 1}</div>
        ${L.sa ? `<div class="sa" lang="sa">${esc(x.sa).replace(/\n/g, '<br>')}</div>` : ''}
        ${L.tr ? `<div class="tr" lang="sa-Latn">${esc(x.tr).replace(/\n/g, '<br>')}</div>` : ''}
        ${L.en ? `<div class="en">${esc(x.en)}</div>` : ''}</article>`).join('')}
    </div>
    ${h.verses.length > 1 ? `<div class="verse-nav"><button class="icon-btn" data-act="verse-step" data-d="-1" aria-label="Previous verse">${I.back}</button>
      <div class="dots">${h.verses.map((_, i) => `<button data-act="verse-go" data-i="${i}" aria-label="Verse ${i + 1}" ${i === 0 ? 'aria-current="true"' : ''}></button>`).join('')}</div>
      <button class="icon-btn" data-act="verse-step" data-d="1" aria-label="Next verse">${I.next}</button></div>` : '<div style="height:18px"></div>'}
    <h2 class="h-sec">Commentary on verse <span id="cv-num">1</span></h2>
    <div class="comm-grid" id="comm"></div>
    <p class="cite">${esc(h.source)}${h.seer ? ` Seer: ${esc(h.seer)}.` : ''}</p>
    <a class="upsell" href="#/premium"><span><b>Add to study list</b><br><span class="muted small">Save verses and track what you have read</span></span><span class="plus">Plus</span></a>
  </div>`, 'vedas');
  const strip = $('#verses');
  const show = (i) => {
    $('#cv-num').textContent = i + 1;
    const c = com[i] || {};
    $('#comm').innerHTML = [['traditional', 'Traditional', 'b-outlet'], ['scholarly', 'Scholarly', 'b-user'], ['modern', 'Modern', 'b-verified']]
      .map(([k, l, cls]) => `<div class="comm"><span class="badge ${cls}">${l}</span><div>${c[k] ? esc(c[k]) : '<span class="muted">Not added yet.</span>'}</div></div>`).join('');
    $$('.dots button').forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  };
  show(0);
  let t; strip.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => show(Math.round(strip.scrollLeft / strip.clientWidth)), 80); });
  strip.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); stepVerse(e.key === 'ArrowRight' ? 1 : -1); } });
}
function stepVerse(d) { const s = $('#verses'); if (s) s.scrollTo({ left: Math.round(s.scrollLeft / s.clientWidth + d) * s.clientWidth, behavior: 'smooth' }); }

// ---------------------------------------------------------------- legal
const OFFICER = config.grievanceOfficer || {};
const LEGAL = {
  guidelines: ['Community guidelines', `
    <p>Sour Riot exists to show what is actually happening. Disagree as hard as you like, but play fair.</p>
    <h2>Label honestly</h2><p>Every post needs a label (news, opinion, question, eyewitness or analysis) and a topic. News needs a source link, photo or video. Member posts are marked unverified unless the account is verified.</p>
    <h2>Back up claims about people</h2><p>Don't present claims about real people as fact without a source. No gossip or rumours about private individuals. No sharing anyone's address, phone number or other personal details.</p>
    <h2>Not allowed</h2><ul><li>Hate speech or slurs against any group</li><li>Harassment, threats or calls to violence</li><li>Sexual content, and anything that sexualises or endangers children</li><li>Graphic violence shared to shock</li><li>Spam, scams and undisclosed ads</li><li>Copying whole articles. Share a link and your own words instead.</li><li>Impersonating a person or organisation</li></ul>
    <h2>How moderation works</h2><p>A new member's first 3 posts are reviewed before they go live. After that, posts publish straight away and an automated check plus reader flags catch problems. Five flags hide a member post until a moderator looks. Short video unlocks after 3 approved posts and a week on the site.</p>
    <h2>Votes</h2><p>One vote per account. Votes from accounts younger than a week count half, and vote rings are removed. Big accounts get no extra reach.</p>`],
  terms: ['Terms of use', `
    <p><b>Draft. Have a lawyer review before launch.</b> Last updated [DATE].</p>
    <h2>Who we are</h2><p>Sour Riot (sourriot.com) is run by [YOUR NAME OR COMPANY], [ADDRESS], India. Contact: [EMAIL].</p>
    <h2>Using Sour Riot</h2><p>You need an account to read and post. You must be at least 18, or have a parent's permission. You are responsible for what you post and must follow the community guidelines.</p>
    <h2>Your content</h2><p>You keep ownership of what you post. You give Sour Riot permission to host, display and share it on the site. Don't post anything you don't have the right to share.</p>
    <h2>Third-party news</h2><p>Headlines and short snippets from other publishers link back to the original. Those publishers own their content. To ask us to remove a link, use the grievance form.</p>
    <h2>Removal and suspension</h2><p>We may remove content or suspend accounts that break these terms or the law, and we act on valid court orders and government notices within the time the IT Rules require.</p>
    <h2>Disclaimer</h2><p>Content is provided as is. Member posts are the views of their authors. Verify before you rely on anything here.</p>
    <h2>Law</h2><p>These terms are governed by the laws of India. Courts in [CITY] have jurisdiction.</p>`],
  privacy: ['Privacy policy', `
    <p><b>Draft. Have a lawyer review before launch.</b> Last updated [DATE].</p>
    <h2>What we collect</h2><ul><li>Your email address (and your name if you sign in with Google)</li><li>Your handle, settings, topics, keywords and muted words</li><li>What you post, vote on, comment on and flag</li><li>Basic technical logs kept by our hosting providers</li></ul>
    <h2>Why</h2><p>To run your account, build your feed, keep the community safe, and meet legal duties.</p>
    <h2>Who processes it</h2><p>Supabase (database and sign-in), Cloudflare (hosting), and, if enabled, Anthropic (automated moderation checks on posts). We don't sell your data.</p>
    <h2>Your rights</h2><p>You can see and change your settings any time, delete your posts, and ask us to delete your account by writing to [EMAIL]. You can complain to our grievance officer.</p>
    <h2>Retention</h2><p>Old news links nobody engaged with are deleted after about 30 days. Your account data is kept until you delete your account.</p>`],
};
function legalPage(key) {
  const L = LEGAL[key] || LEGAL.guidelines;
  const html = `<article class="legal col"><h1 class="h-page">${L[0]}</h1>${L[1]}</article>`;
  if (S.user && S.profile?.onboarded) mount(html, '');
  else $('#app').innerHTML = `<header class="topbar"><div class="wrap"><div class="topbar-row"><a class="wordmark" href="#/">SOUR RIOT</a></div></div></header><main class="wrap">${html}</main>`;
}
function grievancePage() {
  const html = `<div class="col"><h1 class="h-page">Report content or a grievance</h1>
    <p class="lead">Use this form to report unlawful content, impersonation, intimate images shared without consent, copyright issues, or a problem with your account.</p>
    <div class="panel" style="margin-bottom:18px"><h2 class="h-sec">Grievance officer</h2>
      <p style="margin:0">${esc(OFFICER.name || '[NAME]')}<br>${esc(OFFICER.email || '[EMAIL]')}<br>${esc(OFFICER.address || '[ADDRESS IN INDIA]')}</p>
      <p class="muted small" style="margin-bottom:0">We acknowledge complaints quickly and act within the time limits set by India's IT Rules.</p></div>
    <form id="griev-form" class="panel">
      <label class="field"><span>Your name</span><input class="input" name="name" required maxlength="100"></label>
      <label class="field"><span>Your email</span><input class="input" name="email" type="email" required maxlength="200"></label>
      <label class="field"><span>Link to the content (if any)</span><input class="input" name="content_url" maxlength="500" placeholder="https://sourriot.com/#/item/…"></label>
      <label class="field"><span>Type of complaint</span><select class="select" name="category">${[['unlawful', 'Unlawful content'], ['impersonation', 'Impersonation'], ['nudity', 'Nudity or intimate images'], ['copyright', 'Copyright'], ['defamation', 'Defamation'], ['account', 'My account'], ['other', 'Other']].map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <label class="field"><span>Details</span><textarea class="textarea" name="details" required minlength="10" maxlength="4000"></textarea></label>
      <button class="btn primary">Send complaint</button><p class="err-text" id="griev-err" role="alert"></p></form></div>`;
  if (S.user && S.profile?.onboarded) mount(html, '');
  else $('#app').innerHTML = `<header class="topbar"><div class="wrap"><div class="topbar-row"><a class="wordmark" href="#/">SOUR RIOT</a></div></div></header><main class="wrap">${html}</main>`;
}

// ---------------------------------------------------------------- events
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act; const id = el.dataset.id ? +el.dataset.id : null;
  switch (a) {
    case 'open': S.sheetViaClick = true; return; // let the link navigate
    case 'view': {
      S.view = el.dataset.v; try { localStorage.setItem('sr_view', S.view); } catch {}
      $$('[data-act="view"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === S.view));
      return renderFeedList();
    }
    case 'sort': return feedPage('board', { sort: el.dataset.v });
    case 'more': return loadMore();
    case 'retry': return onRoute();
    case 'vote': {
      e.preventDefault();
      const src = S.sheetItem?.id === id ? S.sheetItem : S.feed?.items.find((x) => x.id === id); if (!src) return;
      const want = +el.dataset.v; const old = src.my_vote || 0; const next = old === want ? 0 : want;
      const upd = { ...src, my_vote: next, up_count: src.up_count - (old === 1) + (next === 1), down_count: src.down_count - (old === -1) + (next === -1) };
      if (S.sheetItem?.id === id) { S.sheetItem = upd; renderSheet(); }
      patchStory(upd);
      try { await api.vote(id, next); } catch (err) { fail(err); if (S.sheetItem?.id === id) { S.sheetItem = src; renderSheet(); } patchStory(src); }
      return;
    }
    case 'needs-source': {
      const it = S.sheetItem; const on = !it.my_needs_source;
      try { await api.needsSource(id, on); S.sheetItem = { ...it, my_needs_source: on, needs_source_count: it.needs_source_count + (on ? 1 : -1) }; renderSheet(); patchStory(S.sheetItem); toast(on ? 'Marked as needing a source' : 'Removed your source request'); } catch (err) { fail(err); }
      return;
    }
    case 'flag': return flagDialog(id);
    case 'close-pop': return el.closest('.pop')?.remove();
    case 'share': {
      const url = `${location.origin}/#/item/${id}`;
      try { if (navigator.share) await navigator.share({ title: S.sheetItem?.title, url }); else { await navigator.clipboard.writeText(url); toast('Link copied'); } } catch {}
      return;
    }
    case 'close-sheet': return closeSheetNav();
    case 'reply': S.replyTo = { id: +el.dataset.cid, h: el.dataset.h }; $('#reply-to').classList.remove('hidden'); $('#reply-to span').textContent = el.dataset.h; return $('#cmt').focus();
    case 'cancel-reply': S.replyTo = null; return $('#reply-to').classList.add('hidden');
    case 'del-comment': {
      if (!confirm('Delete this comment?')) return;
      try { await api.deleteComment(+el.dataset.cid); S.sheetComments = await api.comments(S.sheetItem.id); renderSheet(); } catch (err) { fail(err); }
      return;
    }
    case 'del-item': {
      if (!confirm('Delete your post for good?')) return;
      try { await api.deleteItem(id); toast('Post deleted'); closeSheet(); go('#/me'); } catch (err) { fail(err); }
      return;
    }
    case 'mod': {
      try {
        await api.moderate(id, el.dataset.a);
        toast({ approve: 'Approved', reject: 'Rejected', hide: 'Hidden', restore: 'Restored' }[el.dataset.a]);
        if (S.sheetOpen) { S.sheetItem = await api.item(id); renderSheet(); }
        if (parseHash().parts[0] === 'admin' && !S.sheetOpen) adminPage();
      } catch (err) { fail(err); }
      return;
    }
    case 'follow': return toggleFollow(el.dataset.slug);
    case 'ptype': S.compose.type = el.dataset.v; if (el.dataset.v !== 'media') Object.assign(S.compose, { file: null, preview: null, isVideo: false }); return rerenderCompose();
    case 'tag-add': return addTag(el.dataset.key);
    case 'tag-del': S.edit[el.dataset.key].splice(+el.dataset.i, 1); return refreshEditor();
    case 'pick-lang': { const v = el.dataset.v; const L = S.edit.langs; S.edit.langs = L.includes(v) ? L.filter((x) => x !== v) : [...L, v]; return refreshEditor(); }
    case 'pick-topic': { const v = el.dataset.v; const L = S.edit.topics; S.edit.topics = L.includes(v) ? L.filter((x) => x !== v) : [...L, v]; return refreshEditor(); }
    case 'pick-view': S.edit.feed_view = el.dataset.v; return refreshEditor();
    case 'ob-back': S.ob.step--; return renderOnboarding();
    case 'signout': await api.signOut(); S.user = null; S.profile = null; return go('#/login');
    case 'google': try { await api.signInGoogle(); } catch (err) { $('#login-err').textContent = err.message; } return;
    case 'login-back': return renderLogin('email');
    case 'admin-tab': S.adminTab = el.dataset.v; return adminPage();
    case 'prop': try { await api.reviewProposal(id, el.dataset.ok === '1'); S.topics = await api.topics(); adminPage(); } catch (err) { fail(err); } return;
    case 'set-user': {
      try { await api.setUser(el.dataset.uid, el.dataset.ver === '' ? null : el.dataset.ver === '1', el.dataset.role || null); toast('Member updated'); $('#user-search')?.requestSubmit(); } catch (err) { fail(err); }
      return;
    }
    case 'veda-mode': S.vedaMode = el.dataset.v; return vedasHome();
    case 'layer': { const k = el.dataset.v; S.layers[k] = !S.layers[k]; if (!Object.values(S.layers).some(Boolean)) S.layers[k] = true; const r = parseHash(); return hymnPage(r.parts[1], r.parts[2]); }
    case 'verse-step': return stepVerse(+el.dataset.d);
    case 'verse-go': { const s = $('#verses'); return s.scrollTo({ left: +el.dataset.i * s.clientWidth, behavior: 'smooth' }); }
    case 'notify': return toast("Noted. We'll tell you when Premium opens.");
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.id === 'file') return pickFile(el);
  if (el.dataset.act === 'src-toggle') {
    try { await api.updateSource(+el.dataset.id, { [el.dataset.f]: el.checked, ...(el.dataset.f === 'active' && el.checked ? { fail_count: 0 } : {}) }); toast('Source updated'); } catch (err) { fail(err); el.checked = !el.checked; }
  }
  if (el.dataset.act === 'griev') { try { await api.setGrievance(+el.dataset.id, el.value); toast('Status updated'); } catch (err) { fail(err); } }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if ($('.pop')) return $('.pop').remove(); if (S.sheetOpen) return closeSheetNav(); }
  if (e.key === 'Enter' && e.target.dataset?.tagInput) { e.preventDefault(); addTag(e.target.dataset.tagInput); }
  if (e.key === 'Enter' && e.target.id === 'cmt' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('#cmt-form').requestSubmit(); }
  if (e.key === 'Tab' && S.sheetOpen && !$('.pop')) { // keep focus inside the open sheet
    const f = $$('#sheet-root a[href], #sheet-root button, #sheet-root textarea, #sheet-root [tabindex="0"]');
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
});

document.addEventListener('submit', async (e) => {
  const f = e.target;
  if (f.id === 'post-form' || f.id === 'ob-form' || f.id === 'email-form' || f.id === 'code-form' || f.id === 'cmt-form' || f.id === 'settings-form' || f.id === 'propose-form' || f.id === 'search-form' || f.id === 'griev-form' || f.id === 'add-source' || f.id === 'user-search') e.preventDefault();
  const fd = new FormData(f);
  const btn = f.querySelector('button:not([type=button])');
  const busy = async (fn) => { if (btn) btn.disabled = true; try { await fn(); } finally { if (btn && document.contains(btn)) btn.disabled = false; } };

  if (f.id === 'post-form') return submitPost(f);
  if (f.id === 'ob-form') return busy(obNext);
  if (f.id === 'email-form') return busy(async () => {
    const email = fd.get('email').trim();
    try { await api.signInEmail(email); renderLogin('code', email); } catch (err) { $('#login-err').textContent = err.message; }
  });
  if (f.id === 'code-form') return busy(async () => {
    try {
      if (DEMO && fd.get('code') !== '123456') throw new Error('In demo mode the code is 123456.');
      await api.verifyCode(f.dataset.email, fd.get('code').trim());
      await afterAuth();
    } catch (err) { $('#login-err').textContent = /expired|invalid/i.test(err.message) ? 'That code is wrong or has expired. Request a new one.' : err.message; }
  });
  if (f.id === 'cmt-form') return busy(async () => {
    const body = $('#cmt').value.trim(); if (!body) return;
    try { await api.addComment(S.sheetItem.id, body, S.replyTo?.id); S.replyTo = null; S.sheetComments = await api.comments(S.sheetItem.id); S.sheetItem.comment_count = S.sheetComments.length; renderSheet(); patchStory(S.sheetItem); } catch (err) { fail(err); }
  });
  if (f.id === 'settings-form') return busy(async () => {
    if (!S.edit.langs.length) return toast('Pick at least one language.', true);
    try {
      S.profile = { ...S.profile, ...(await api.updateProfile({ display_name: fd.get('display_name').trim() || null, bio: fd.get('bio').trim() || null, langs: S.edit.langs, topics: S.edit.topics, keywords: S.edit.keywords, blocked: S.edit.blocked, feed_view: S.edit.feed_view })) };
      S.view = null; try { localStorage.removeItem('sr_view'); } catch {}
      toast('Settings saved');
    } catch (err) { fail(err); }
  });
  if (f.id === 'propose-form') return busy(async () => { try { await api.proposeTopic(fd.get('keyword').trim(), fd.get('note').trim()); f.reset(); toast('Thanks. A moderator will review your suggestion.'); } catch (err) { fail(err); } });
  if (f.id === 'search-form') return go(`#/search?q=${encodeURIComponent(fd.get('q').trim())}`);
  if (f.id === 'griev-form') return busy(async () => {
    try { await api.grievance({ name: fd.get('name').trim(), email: fd.get('email').trim(), content_url: fd.get('content_url').trim() || null, category: fd.get('category'), details: fd.get('details').trim() }); f.innerHTML = '<h2 class="h-sec">Complaint received</h2><p class="muted" style="margin:0">Our grievance officer will reply to your email.</p>'; }
    catch (err) { $('#griev-err').textContent = err.message; }
  });
  if (f.id === 'add-source') return busy(async () => {
    try { await api.addSource({ name: fd.get('name').trim(), feed_url: fd.get('feed_url').trim(), type: fd.get('type'), lang: fd.get('lang'), default_topic: fd.get('default_topic') || null }); toast('Source added. The collector will pick it up on its next run.'); adminPage(); } catch (err) { fail(err); }
  });
  if (f.id === 'user-search') return busy(async () => {
    try {
      const us = await api.findUsers(fd.get('q').trim());
      $('#user-results').innerHTML = us.length ? us.map((u) => `<div class="list-row"><div class="grow"><div class="t">@${esc(u.handle || '(no handle yet)')}</div><div class="meta"><span>${u.approved_posts} approved posts</span><span>${esc(u.role)}</span>${u.is_verified ? '<span class="badge b-verified">Verified</span>' : ''}</div></div>
        <div class="row"><button class="btn small" data-act="set-user" data-uid="${attr(u.id)}" data-ver="${u.is_verified ? '0' : '1'}">${u.is_verified ? 'Remove verified' : 'Verify'}</button>
        ${isAdmin() ? `<select class="select" style="width:auto" aria-label="Role" onchange="this.nextElementSibling.dataset.role=this.value"><option value="user" ${u.role === 'user' ? 'selected' : ''}>Member</option><option value="moderator" ${u.role === 'moderator' ? 'selected' : ''}>Moderator</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option></select><button class="btn small" data-act="set-user" data-uid="${attr(u.id)}" data-ver="" data-role="${attr(u.role)}">Save role</button>` : ''}</div></div>`).join('')
        : '<p class="muted">No members match.</p>';
    } catch (err) { fail(err); }
  });
});

window.addEventListener('resize', () => { const sm = $('[data-sm-only]'); if (sm) sm.classList.toggle('hidden', window.innerWidth > 560); });
window.addEventListener('hashchange', onRoute);

// ---------------------------------------------------------------- boot
async function afterAuth() {
  S.user = true;
  const [p, t] = await Promise.all([api.me(), api.topics()]);
  S.profile = p; S.topics = t;
  if (!p) throw new Error('Could not load your profile. Check that schema.sql ran in Supabase.');
  onRoute();
}

async function boot() {
  try {
    const user = await api.init();
    onAuth(async (u) => {
      if (u && !S.profile) { try { await afterAuth(); } catch (e) { fail(e); } }
      if (!u && S.user) { S.user = null; S.profile = null; onRoute(); }
    });
    if (user) await afterAuth(); else onRoute();
    const note = takeNotice(); if (note) toast(note, true);
  } catch (e) {
    $('#app').innerHTML = `<div class="wrap empty"><span class="wordmark">SOUR RIOT</span><h1 class="h-page" style="margin-top:24px">Couldn't start</h1><p class="muted">${esc(e.message)}</p><button class="btn" onclick="location.reload()">Reload</button></div>`;
  }
}
boot();
