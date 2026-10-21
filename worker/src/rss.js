// Small RSS / Atom parser that runs inside a Cloudflare Worker (no DOM needed).

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

export function decodeEntities(s = '') {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      try { return String.fromCodePoint(n); } catch { return ''; }
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

function unCdata(s = '') {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

function dropTags(s) {
  return s
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
}

export function stripHtml(s = '') {
  s = unCdata(s);
  // Atom feeds often escape their HTML (&lt;div&gt;), so decode and strip twice
  let out = decodeEntities(dropTags(s));
  if (/<[a-z/][^>]*>/i.test(out)) out = decodeEntities(dropTags(out));
  return out.replace(/\s+/g, ' ').trim();
}

function tag(block, name) {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i');
  const m = block.match(re);
  return m ? unCdata(m[1]).trim() : '';
}

function attr(block, tagName, attrName, filter) {
  const re = new RegExp(`<${tagName}\\b([^>]*)\\/?>`, 'gi');
  let m;
  while ((m = re.exec(block))) {
    const attrs = m[1];
    if (filter && !filter(attrs)) continue;
    const a = attrs.match(new RegExp(`${attrName}\\s*=\\s*["']([^"']+)["']`, 'i'));
    if (a) return decodeEntities(a[1]);
  }
  return '';
}

function firstImg(html) {
  const m = unCdata(html).match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i)
    || decodeEntities(html).match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i);
  return m ? decodeEntities(m[1]) : '';
}

function clip(s, n) {
  if (!s) return '';
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const sp = cut.lastIndexOf(' ');
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut) + '…';
}

function cleanUrl(u) {
  if (!u) return '';
  u = decodeEntities(u.trim());
  if (!/^https?:\/\//i.test(u)) return '';
  return u;
}

// Returns [{ title, url, summary, image, published }]
export function parseFeed(xml, limit = 25) {
  if (!xml || typeof xml !== 'string') return [];
  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const blocks = xml.match(isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi) || [];
  const out = [];

  for (const b of blocks.slice(0, limit)) {
    const title = clip(stripHtml(tag(b, 'title')), 280);
    let url = '';
    if (isAtom) {
      url = attr(b, 'link', 'href', (a) => !/rel\s*=\s*["'](?!alternate)/i.test(a)) || attr(b, 'link', 'href');
    } else {
      url = stripHtml(tag(b, 'link')) || attr(b, 'link', 'href') || stripHtml(tag(b, 'guid'));
    }
    url = cleanUrl(url);
    if (!title || title.length < 3 || !url) continue;

    const rawDesc = tag(b, 'description') || tag(b, 'summary') || tag(b, 'content:encoded') || tag(b, 'content');
    let summary = stripHtml(rawDesc)
      .replace(/submitted by\s+\/u\/\S+.*$/i, '')   // reddit footer
      .replace(/\[link\]\s*\[comments\]\s*$/i, '')
      .replace(/The post .* appeared first on .*$/i, '')
      .trim();
    if (summary.toLowerCase() === title.toLowerCase()) summary = '';
    summary = clip(summary, 280);

    const image = cleanUrl(
      attr(b, 'media:content', 'url', (a) => !/medium\s*=\s*["']video/i.test(a) && !/type\s*=\s*["']video/i.test(a)) ||
      attr(b, 'media:thumbnail', 'url') ||
      attr(b, 'enclosure', 'url', (a) => /type\s*=\s*["']image/i.test(a)) ||
      firstImg(rawDesc) || firstImg(tag(b, 'content:encoded'))
    );

    const dateText = tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date');
    let published = Date.parse(stripHtml(dateText));
    if (!Number.isFinite(published) || published > Date.now() + 5 * 60 * 1000) published = Date.now();

    out.push({ title, url, summary, image, published: new Date(published).toISOString() });
  }
  return out;
}

// Tag an article with up to 3 topics using each topic's keyword list.
export function tagTopics(text, topics, defaultTopic) {
  const hay = ' ' + text.toLowerCase() + ' ';
  const found = [];
  if (defaultTopic) found.push(defaultTopic);
  for (const t of topics) {
    if (found.includes(t.slug)) continue;
    if ((t.keywords || []).some((k) => k && hay.includes(k.toLowerCase()))) found.push(t.slug);
    if (found.length >= 3) break;
  }
  return found;
}
