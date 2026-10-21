import { parseFeed, tagTopics, stripHtml } from '../src/rss.js';
import assert from 'node:assert/strict';

const rss = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>X</title>
<item><title><![CDATA[Bengaluru metro &amp; BMTC: new route]]></title><link>https://ex.com/a?x=1&amp;y=2</link>
<description><![CDATA[<p>The <b>new</b> line opens</p><img src="https://img.ex/1.jpg"/>]]></description>
<pubDate>Tue, 20 Oct 2026 10:00:00 +0530</pubDate></item>
<item><title>भारत में चुनाव</title><link>https://ex.com/b</link><media:content url="https://img.ex/2.jpg" medium="image"/>
<description>सरकार ने कहा</description><pubDate>Wed, 21 Oct 2026 08:00:00 GMT</pubDate></item>
<item><title></title><link>https://ex.com/empty</link></item>
</channel></rss>`;
const r = parseFeed(rss);
assert.equal(r.length, 2);
assert.equal(r[0].title, 'Bengaluru metro & BMTC: new route');
assert.equal(r[0].url, 'https://ex.com/a?x=1&y=2');
assert.equal(r[0].summary, 'The new line opens');
assert.equal(r[0].image, 'https://img.ex/1.jpg');
assert.equal(r[1].image, 'https://img.ex/2.jpg');
assert.equal(r[1].published, '2026-10-21T08:00:00.000Z');

const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>r/bangalore</title>
<entry><title>Traffic on ORR today</title><link rel="self" href="https://self.ex"/><link href="https://www.reddit.com/r/bangalore/comments/abc/traffic/"/>
<content type="html">&lt;div&gt;Anyone else stuck?&lt;/div&gt; submitted by &lt;a href="x"&gt;/u/someone&lt;/a&gt; [link] [comments]</content>
<media:thumbnail url="https://thumb.ex/t.jpg"/><updated>2026-10-21T05:00:00+00:00</updated></entry></feed>`;
const a = parseFeed(atom);
assert.equal(a.length, 1);
assert.equal(a[0].url, 'https://www.reddit.com/r/bangalore/comments/abc/traffic/');
assert.equal(a[0].summary, 'Anyone else stuck?');
assert.equal(a[0].image, 'https://thumb.ex/t.jpg');

const topics = [{ slug: 'local', keywords: ['bengaluru', 'metro'] }, { slug: 'politics', keywords: ['चुनाव'] }, { slug: 'sports', keywords: ['ipl'] }];
assert.deepEqual(tagTopics(r[0].title, topics, null), ['local']);
assert.deepEqual(tagTopics(r[1].title, topics, 'local'), ['local', 'politics']);
assert.equal(stripHtml('a &#8216;quote&#8217; &nbsp; b'), 'a ‘quote’ b');
console.log('All RSS parser tests passed');
