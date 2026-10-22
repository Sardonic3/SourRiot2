// =====================================================================
//  SOUR RIOT · data layer
//  Talks to Supabase when config.js has your keys; otherwise runs a
//  local demo so you can click around before the backend exists.
// =====================================================================

const CFG = window.SOURRIOT_CONFIG || {};
export const DEMO = !CFG.supabaseUrl || !CFG.supabaseAnonKey || new URLSearchParams(location.search).has('demo');

let sb = null;
const authListeners = [];
let liveNotice = null;
export const takeNotice = () => { const n = liveNotice; liveNotice = null; return n; };

async function client() {
  if (sb) return sb;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
  sb = createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
    auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return sb;
}

function must({ data, error }) {
  if (error) throw new Error(friendly(error.message || String(error)));
  return data;
}

function friendly(msg) {
  if (/duplicate key.*handle/i.test(msg)) return 'That handle is taken. Try another.';
  if (/duplicate key.*flags/i.test(msg)) return 'You already flagged this.';
  if (/violates check constraint.*handle/i.test(msg)) return 'Handles use 3–20 lowercase letters, numbers or _.';
  if (/JWT|not authenticated/i.test(msg)) return 'Your session ended. Sign in again.';
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Could not reach the server. Check your connection.';
  return msg.replace(/^.*?ERROR:\s*/i, '');
}

function normItem(r, myVote, mySrc) {
  if (!r) return null;
  return {
    id: r.id, kind: r.kind, title: r.title, summary: r.summary, body: r.body, url: r.url,
    image_url: r.image_url, video_url: r.video_url, lang: r.lang, topics: r.topics || [],
    post_type: r.post_type, label: r.label, status: r.status,
    verified: !!(r.verified || r.profiles?.is_verified || r.author_verified),
    up_count: r.up_count, down_count: r.down_count, vote_score: r.vote_score,
    needs_source_count: r.needs_source_count, comment_count: r.comment_count, flag_count: r.flag_count,
    published_at: r.published_at, mod_note: r.mod_note, ai_verdict: r.ai_verdict, ai_reason: r.ai_reason,
    source_name: r.source_name ?? r.sources?.name ?? null,
    source_home: r.source_home ?? r.sources?.homepage ?? null,
    author_handle: r.author_handle ?? r.profiles?.handle ?? null,
    author_verified: !!(r.author_verified ?? r.profiles?.is_verified),
    author_id: r.author_id,
    my_vote: myVote ?? r.my_vote ?? 0,
    my_needs_source: mySrc ?? !!r.my_needs_source,
  };
}

// ---------------------------------------------------------------- real backend
const live = {
  async init() {
    const c = await client();
    c.auth.onAuthStateChange((_e, session) => authListeners.forEach((f) => f(session?.user || null)));
    // finish a sign-in link: swap the ?code=… for a session, and remember any problem
    const qs = new URLSearchParams(location.search);
    const hs = new URLSearchParams(location.hash.replace(/^#\/?\??/, ''));
    const code = qs.get('code');
    const urlErr = qs.get('error_description') || hs.get('error_description');
    if (urlErr) liveNotice = 'Sign-in link problem: ' + urlErr.replace(/\+/g, ' ') + '. Request a new one.';
    if (code) {
      const { error } = await c.auth.exchangeCodeForSession(code);
      if (error) liveNotice = /code verifier/i.test(error.message)
        ? 'That link was opened in a different browser or tab from where you asked for it. Open it in the same Safari, or use the 6-digit code.'
        : 'Sign-in link failed: ' + error.message + '. Request a new one.';
    }
    if (code || urlErr) history.replaceState(null, '', location.pathname + (location.hash.startsWith('#/') ? location.hash : ''));
    const { data } = await c.auth.getSession();
    return data.session?.user || null;
  },
  async signInEmail(email) {
    const c = await client();
    must(await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + '/' } }));
  },
  async verifyCode(email, token) {
    const c = await client();
    return must(await c.auth.verifyOtp({ email, token, type: 'email' })).user;
  },
  async signInGoogle() {
    const c = await client();
    must(await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } }));
  },
  async signOut() { const c = await client(); await c.auth.signOut(); },
  async me() {
    const c = await client();
    const { data: { user } } = await c.auth.getUser();
    if (!user) return null;
    let p = must(await c.from('profiles').select('*').eq('id', user.id).maybeSingle());
    if (!p) { // profile trigger may lag a moment after sign-up
      await new Promise((r) => setTimeout(r, 800));
      p = must(await c.from('profiles').select('*').eq('id', user.id).maybeSingle());
    }
    return p ? { ...p, email: user.email } : null;
  },
  async updateProfile(patch) {
    const c = await client();
    const { data: { user } } = await c.auth.getUser();
    return must(await c.from('profiles').update(patch).eq('id', user.id).select('*').single());
  },
  async handleTaken(h) {
    const c = await client();
    const r = must(await c.from('profiles').select('id').eq('handle', h).limit(1));
    return r.length > 0;
  },
  async topics() { const c = await client(); return must(await c.from('topics').select('*').order('sort')); },
  async feed({ tab = 'feed', sort = 'hot', topic = null, q = null, offset = 0, limit = 24 }) {
    const c = await client();
    const rows = must(await c.rpc('get_feed', { p_tab: tab, p_sort: sort, p_topic: topic, p_q: q, p_limit: limit, p_offset: offset }));
    return rows.map((r) => normItem(r));
  },
  async item(id) {
    const c = await client();
    const r = must(await c.from('items').select('*, sources(name,homepage), profiles(handle,is_verified)').eq('id', id).maybeSingle());
    if (!r) return null;
    const { data: { user } } = await c.auth.getUser();
    const [v, s] = await Promise.all([
      c.from('votes').select('value').eq('item_id', id).eq('user_id', user.id).maybeSingle(),
      c.from('source_requests').select('item_id').eq('item_id', id).eq('user_id', user.id).maybeSingle(),
    ]);
    return normItem(r, v.data?.value || 0, !!s.data);
  },
  async vote(id, value) {
    const c = await client();
    const { data: { user } } = await c.auth.getUser();
    if (value === 0) must(await c.from('votes').delete().eq('item_id', id).eq('user_id', user.id));
    else must(await c.from('votes').upsert({ item_id: id, user_id: user.id, value }, { onConflict: 'item_id,user_id' }));
  },
  async needsSource(id, on) {
    const c = await client();
    const { data: { user } } = await c.auth.getUser();
    if (on) must(await c.from('source_requests').insert({ item_id: id, user_id: user.id }));
    else must(await c.from('source_requests').delete().eq('item_id', id).eq('user_id', user.id));
  },
  async flag(id, reason, note) {
    const c = await client();
    must(await c.from('flags').insert({ item_id: id, reason, note: note || null }));
  },
  async comments(id) {
    const c = await client();
    return must(await c.from('comments').select('*, profiles(handle,is_verified)').eq('item_id', id).order('created_at'));
  },
  async addComment(id, body, parent_id) {
    const c = await client();
    return must(await c.from('comments').insert({ item_id: id, body, parent_id: parent_id || null }).select('*, profiles(handle,is_verified)').single());
  },
  async deleteComment(cid) { const c = await client(); must(await c.from('comments').delete().eq('id', cid)); },
  async upload(file) {
    const c = await client();
    const { data: { user } } = await c.auth.getUser();
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    must(await c.storage.from('media').upload(path, file, { contentType: file.type, upsert: false }));
    return c.storage.from('media').getPublicUrl(path).data.publicUrl;
  },
  async createPost(row) {
    const c = await client();
    const { data: { user } } = await c.auth.getUser();
    return must(await c.from('items').insert({ ...row, kind: 'user', author_id: user.id }).select('*').single());
  },
  async deleteItem(id) { const c = await client(); must(await c.from('items').delete().eq('id', id)); },
  async proposeTopic(keyword, note) {
    const c = await client();
    const { data: { user } } = await c.auth.getUser();
    must(await c.from('topic_proposals').insert({ keyword, note: note || null, proposed_by: user.id }));
  },
  async grievance(row) { const c = await client(); must(await c.from('grievances').insert(row)); },

  // ---- staff
  async queue() {
    const c = await client();
    const rows = must(await c.from('items').select('*, profiles(handle,is_verified,approved_posts)').eq('status', 'pending').order('created_at').limit(50));
    return rows.map((r) => ({ ...normItem(r), author_posts: r.profiles?.approved_posts }));
  },
  async flagged() {
    const c = await client();
    const items = must(await c.from('items').select('*, sources(name,homepage), profiles(handle,is_verified)')
      .or('flag_count.gt.0,status.eq.hidden').order('flag_count', { ascending: false }).limit(50));
    const ids = items.map((i) => i.id);
    const flags = ids.length ? must(await c.from('flags').select('*').in('item_id', ids).eq('status', 'open')) : [];
    return items.map((i) => ({ ...normItem(i), flags: flags.filter((f) => f.item_id === i.id) }));
  },
  async moderate(id, action, note) { const c = await client(); must(await c.rpc('moderate_item', { p_id: id, p_action: action, p_note: note || null })); },
  async sources() { const c = await client(); return must(await c.from('sources').select('*').order('lang').order('name')); },
  async updateSource(id, patch) { const c = await client(); must(await c.from('sources').update(patch).eq('id', id)); },
  async addSource(row) { const c = await client(); must(await c.from('sources').insert(row)); },
  async findUsers(q) {
    const c = await client();
    return must(await c.from('profiles').select('id,handle,display_name,role,is_verified,approved_posts,created_at').ilike('handle', `%${q}%`).limit(20));
  },
  async setUser(id, verified, role) { const c = await client(); must(await c.rpc('set_user_status', { p_user: id, p_verified: verified, p_role: role })); },
  async proposals() { const c = await client(); return must(await c.from('topic_proposals').select('*').eq('status', 'pending').order('created_at')); },
  async reviewProposal(id, approve) { const c = await client(); must(await c.rpc('review_topic_proposal', { p_id: id, p_approve: approve })); },
  async grievances() { const c = await client(); return must(await c.from('grievances').select('*').order('created_at', { ascending: false }).limit(50)); },
  async setGrievance(id, status) { const c = await client(); must(await c.from('grievances').update({ status }).eq('id', id)); },
};

// ---------------------------------------------------------------- demo backend
// Everything below is sample data for preview only.
const now = Date.now();
const H = 3600e3;
const demoTopics = [
  ['politics', 'Politics', 'Parliament, elections, parties, policy'], ['local', 'Local & Cities', 'City news, civic issues, transport'],
  ['tech', 'Tech & AI', 'Technology, startups, AI'], ['business', 'Business & Money', 'Markets, economy, companies'],
  ['sports', 'Sports & Cricket', 'Cricket, football and more'], ['entertainment', 'Entertainment', 'Films, OTT, music'],
  ['science-health', 'Science & Health', 'Science, space, health'], ['jobs-education', 'Jobs & Education', 'Exams, jobs, colleges'],
  ['environment', 'Environment', 'Climate, pollution, wildlife'], ['culture-history', 'Culture & History', 'Heritage, festivals, history'],
].map(([slug, name, description], i) => ({ slug, name, description, sort: i }));

const demo = {
  user: null,
  profile: null,
  items: [
    { id: 1, kind: 'outlet', title: 'Sample story: city bus routes change from Monday, and riders were not told', summary: 'This is preview text. Real stories arrive from your news sources once the collector is running.', url: 'https://example.com/1', lang: 'en', topics: ['local'], verified: true, source_name: 'Demo Daily', up_count: 214, down_count: 9, vote_score: 205, comment_count: 2, needs_source_count: 0, published_at: new Date(now - 0.4 * H).toISOString(), status: 'published' },
    { id: 2, kind: 'reddit', title: 'Sample thread: what landlords really check before renting', summary: 'Preview thread from a Reddit-style source.', url: 'https://example.com/2', lang: 'en', topics: ['local'], source_name: 'r/demo', up_count: 301, down_count: 12, vote_score: 289, comment_count: 0, needs_source_count: 1, published_at: new Date(now - 1.2 * H).toISOString(), status: 'published' },
    { id: 3, kind: 'factcheck', title: 'Sample fact-check: viral photo of a flooded flyover is from 2019', summary: 'Preview fact-check card.', url: 'https://example.com/3', lang: 'en', topics: ['environment'], verified: true, source_name: 'Demo Check', up_count: 88, down_count: 1, vote_score: 87, comment_count: 0, needs_source_count: 0, published_at: new Date(now - 2 * H).toISOString(), status: 'published' },
    { id: 4, kind: 'user', title: 'Our ward office quietly changed its timings. Posting the notice I got.', body: 'Sample user post. On the live site this is written by a member and labelled Unverified until it is backed by a source.', lang: 'en', topics: ['local'], label: 'eyewitness', post_type: 'text', author_handle: 'demo_anita', up_count: 41, down_count: 2, vote_score: 39, comment_count: 1, needs_source_count: 3, published_at: new Date(now - 3 * H).toISOString(), status: 'published' },
    { id: 5, kind: 'outlet', title: 'Sample story: what the new data rules mean for small app makers', summary: 'Preview text for the Tech & AI topic.', url: 'https://example.com/5', lang: 'en', topics: ['tech', 'business'], verified: true, source_name: 'Demo Wire', up_count: 58, down_count: 4, vote_score: 54, comment_count: 0, needs_source_count: 0, published_at: new Date(now - 4 * H).toISOString(), status: 'published' },
    { id: 6, kind: 'blog', title: 'Sample blog: the quiet rule change nobody announced, explained step by step', summary: 'Preview blog post.', url: 'https://example.com/6', lang: 'en', topics: ['politics'], source_name: 'Demo Notes', up_count: 96, down_count: 10, vote_score: 86, comment_count: 0, needs_source_count: 0, published_at: new Date(now - 6 * H).toISOString(), status: 'published' },
    { id: 7, kind: 'outlet', title: 'नमूना खबर: शहर में नई मेट्रो लाइन अगले महीने शुरू होगी', summary: 'यह पूर्वावलोकन पाठ है।', url: 'https://example.com/7', lang: 'hi', topics: ['local'], verified: true, source_name: 'Demo Hindi', up_count: 33, down_count: 1, vote_score: 32, comment_count: 0, needs_source_count: 0, published_at: new Date(now - 5 * H).toISOString(), status: 'published' },
    { id: 8, kind: 'user', title: 'Is anyone else seeing prices jump at the weekly market?', body: 'Sample question post from a newer member.', lang: 'en', topics: ['business'], label: 'question', post_type: 'text', author_handle: 'demo_ravi', up_count: 12, down_count: 0, vote_score: 12, comment_count: 0, needs_source_count: 0, published_at: new Date(now - 7 * H).toISOString(), status: 'published' },
    { id: 9, kind: 'outlet', title: 'Sample story: final over drama as the home side chases 182', summary: 'Preview sports story.', url: 'https://example.com/9', lang: 'en', topics: ['sports'], verified: true, source_name: 'Demo Sport', up_count: 140, down_count: 6, vote_score: 134, comment_count: 0, needs_source_count: 0, published_at: new Date(now - 9 * H).toISOString(), status: 'published' },
  ],
  comments: [
    { id: 1, item_id: 1, user_id: 'x', parent_id: null, body: 'Same thing happened on our route last month.', created_at: new Date(now - 0.3 * H).toISOString(), profiles: { handle: 'demo_anita' } },
    { id: 2, item_id: 1, user_id: 'y', parent_id: 1, body: 'Is there a notice anywhere? Would love a source.', created_at: new Date(now - 0.2 * H).toISOString(), profiles: { handle: 'demo_ravi' } },
    { id: 3, item_id: 4, user_id: 'y', parent_id: null, body: 'Can you post a photo of the notice?', created_at: new Date(now - 2 * H).toISOString(), profiles: { handle: 'demo_ravi' } },
  ],
  votes: {}, srcs: {}, nextId: 100,
};

function demoScore(i, p) {
  const age = (Date.now() - Date.parse(i.published_at)) / H;
  let s = (1 + Math.max(i.vote_score, -0.9) + 0.3 * i.comment_count - 0.2 * i.needs_source_count) / Math.pow(age + 2, 1.4);
  if (p) {
    if ((i.topics || []).some((t) => p.topics.includes(t))) s *= 3;
    if (p.keywords.some((k) => (i.title + ' ' + (i.summary || '')).toLowerCase().includes(k.toLowerCase()))) s *= 4;
  }
  return i.verified ? s * 1.15 : s;
}

const demoApi = {
  async init() {
    try { const saved = JSON.parse(localStorage.getItem('sr_demo_profile') || 'null'); if (saved) { demo.profile = saved; demo.user = { id: 'me' }; } } catch {}
    return demo.user;
  },
  async signInEmail() {},
  async verifyCode() { return demoApi._login(); },
  async signInGoogle() { demoApi._login(); authListeners.forEach((f) => f(demo.user)); },
  _login() {
    demo.user = { id: 'me' };
    demo.profile = demo.profile || { id: 'me', handle: null, display_name: 'You', langs: ['en'], topics: [], keywords: [], blocked: [], feed_view: 'cards', role: 'admin', is_verified: false, approved_posts: 0, credits: 0, onboarded: false, created_at: new Date().toISOString(), email: 'you@example.com' };
    return demo.user;
  },
  async signOut() { demo.user = null; demo.profile = null; try { localStorage.removeItem('sr_demo_profile'); } catch {} authListeners.forEach((f) => f(null)); },
  async me() { return demo.profile; },
  async updateProfile(patch) { Object.assign(demo.profile, patch); try { localStorage.setItem('sr_demo_profile', JSON.stringify(demo.profile)); } catch {} return demo.profile; },
  async handleTaken(h) { return ['demo_anita', 'demo_ravi'].includes(h); },
  async topics() { return demoTopics; },
  async feed({ tab = 'feed', sort = 'hot', topic, q, offset = 0, limit = 24 }) {
    const p = demo.profile;
    let list = demo.items.filter((i) => tab === 'mine' ? i.author_handle === p?.handle : i.status === 'published');
    if (!['mine', 'topic', 'search'].includes(tab)) list = list.filter((i) => p.langs.includes(i.lang) || i.kind === 'user');
    list = list.filter((i) => !p.blocked.some((b) => b && (i.title + ' ' + (i.summary || '')).toLowerCase().includes(b.toLowerCase())));
    if (tab === 'topic') list = list.filter((i) => i.topics.includes(topic));
    if (tab === 'search') list = list.filter((i) => (i.title + ' ' + (i.summary || '')).toLowerCase().includes((q || '').toLowerCase()));
    if (tab === 'fresh') list = list.filter((i) => i.kind === 'user');
    list = list.map((i) => ({ ...i, score: demoScore(i, tab === 'feed' ? p : null) }));
    if (sort === 'new' || tab === 'mine') list.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));
    else if (sort === 'top') list.sort((a, b) => b.vote_score - a.vote_score);
    else list.sort((a, b) => b.score - a.score);
    return list.slice(offset, offset + limit).map((i) => normItem(i, demo.votes[i.id] || 0, !!demo.srcs[i.id]));
  },
  async item(id) { const i = demo.items.find((x) => x.id === +id); return i ? normItem(i, demo.votes[i.id] || 0, !!demo.srcs[i.id]) : null; },
  async vote(id, value) {
    const i = demo.items.find((x) => x.id === +id); const old = demo.votes[id] || 0;
    if (old === 1) i.up_count--; if (old === -1) i.down_count--;
    if (value === 1) i.up_count++; if (value === -1) i.down_count++;
    i.vote_score += value - old; demo.votes[id] = value;
  },
  async needsSource(id, on) { const i = demo.items.find((x) => x.id === +id); i.needs_source_count += on ? 1 : -1; demo.srcs[id] = on; },
  async flag() {},
  async comments(id) { return demo.comments.filter((c) => c.item_id === +id); },
  async addComment(id, body, parent_id) {
    let pid = parent_id || null;
    const par = demo.comments.find((c) => c.id === pid); if (par?.parent_id) pid = par.parent_id;
    const c = { id: demo.nextId++, item_id: +id, user_id: 'me', parent_id: pid, body, created_at: new Date().toISOString(), profiles: { handle: demo.profile.handle } };
    demo.comments.push(c); demo.items.find((x) => x.id === +id).comment_count++; return c;
  },
  async deleteComment(cid) { demo.comments = demo.comments.filter((c) => c.id !== cid && c.parent_id !== cid); },
  async upload(file) { return URL.createObjectURL(file); },
  async createPost(row) {
    const status = demo.profile.approved_posts >= 3 ? 'published' : 'pending';
    const it = { ...row, id: demo.nextId++, kind: 'user', author_handle: demo.profile.handle, status, up_count: 0, down_count: 0, vote_score: 0, comment_count: 0, needs_source_count: 0, published_at: new Date().toISOString() };
    demo.items.unshift(it); return it;
  },
  async deleteItem(id) { demo.items = demo.items.filter((i) => i.id !== +id); },
  async proposeTopic() {},
  async grievance() {},
  async queue() { return demo.items.filter((i) => i.status === 'pending').map((i) => normItem(i)); },
  async flagged() { return demo.items.filter((i) => i.status === 'hidden').map((i) => ({ ...normItem(i), flags: [] })); },
  async moderate(id, action) {
    const i = demo.items.find((x) => x.id === +id);
    if (action === 'approve' || action === 'restore') { if (i.status === 'pending') demo.profile.approved_posts++; i.status = 'published'; }
    else i.status = action === 'reject' ? 'rejected' : 'hidden';
  },
  async sources() { return [{ id: 1, name: 'Demo Daily', feed_url: 'https://example.com/rss', type: 'outlet', lang: 'en', verified: true, active: true, fail_count: 0, last_ok: new Date().toISOString() }]; },
  async updateSource() {}, async addSource() {},
  async findUsers() { return [{ id: 'me', handle: demo.profile.handle, role: 'admin', is_verified: false, approved_posts: demo.profile.approved_posts }]; },
  async setUser() {}, async proposals() { return []; }, async reviewProposal() {}, async grievances() { return []; }, async setGrievance() {},
};

export const api = DEMO ? demoApi : live;
export function onAuth(fn) { authListeners.push(fn); }
export const config = CFG;
