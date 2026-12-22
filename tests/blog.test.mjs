// The blog (README: "Blog"): the articles in content/blog/, turned into pages at build time.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  articleTableOfContents, BLOG_FOLDER, dateLabel, jsonLdScript, languageAttributes, loadBlog,
  prepareArticleHtml, sanitizeArticleHtml,
} from '../scripts/blog.mjs';

const run = promisify(execFile);
const ARTICLE_HTML = [
  '<h2 id="key-takeaways">Key takeaways</h2><ul><li>Collect fees early</li><li>Send one reminder</li></ul>',
  '<h2 id="why-fees-slip">Why fees <em>slip</em></h2><p onclick="steal()">Because nobody asked.</p><script>alert(1)</script>',
  '<h2>No id here</h2><h2 id="what-to-do">What to do</h2><ol><li>Ask</li></ol>',
  '<h2 id="faq">FAQ</h2><h3>Is it hard?</h3><p>No.</p>',
].join('');

test('article HTML keeps its structure and heading ids, and loses anything that could run', () => {
  assert.equal(
    sanitizeArticleHtml('<h2 id="one">One</h2><p>A <a href="https://example.org/a">link</a>.</p>'),
    '<h2 id="one">One</h2><p>A <a href="https://example.org/a">link</a>.</p>',
  );
  assert.equal(sanitizeArticleHtml('<p>a</p><script>alert(1)</script><style>p{}</style><iframe src="https://example.org"></iframe><!-- x --><p>b</p>'), '<p>a</p><p>b</p>');
  const html = sanitizeArticleHtml('<p onclick="x()" style="position:fixed" class="c">hi</p><a href="javascript:alert(1)">bad</a><a href="JaVaScRiPt:alert(1)">worse</a><img src="x" onerror="alert(1)">');
  assert.doesNotMatch(html, /onclick|onerror|style=|class=|javascript:/i);
  assert.match(html, /<p>hi<\/p>/);
  assert.equal(sanitizeArticleHtml('<marquee>hello</marquee><svg onload="x()"><p>in</p></svg>'), 'hello');
  assert.equal(sanitizeArticleHtml('<h1 id="x">Top</h1>'), '<h2>Top</h2>');
  assert.equal(sanitizeArticleHtml('<h2 id="a b">x</h2><h2 id="9">y</h2>'), '<h2>x</h2><h2>y</h2>');
});

test('the table of contents lists each h2 with an id except the FAQ, after the Key takeaways', () => {
  assert.deepEqual(articleTableOfContents(sanitizeArticleHtml(ARTICLE_HTML)), [
    { id: 'key-takeaways', label: 'Key takeaways' },
    { id: 'why-fees-slip', label: 'Why fees slip' },
    { id: 'what-to-do', label: 'What to do' },
  ]);
  const html = prepareArticleHtml(ARTICLE_HTML);
  assert.match(html.slice(html.indexOf('</ul>') + 5), /^<nav class="blog-toc"/);
  assert.match(html, /<h2 id="blog-toc-h">Table of contents<\/h2>/);
  assert.ok(!html.includes('href="#faq"'));
  // The article itself is unchanged around it, in order.
  assert.equal(html.replace(/<nav class="blog-toc"[\s\S]*?<\/nav>/, ''), sanitizeArticleHtml(ARTICLE_HTML));
  assert.match(prepareArticleHtml('<p>Intro</p><h2 id="a">A</h2>'), /^<nav class="blog-toc"[\s\S]*<\/nav><p>Intro<\/p>/);
  assert.equal(prepareArticleHtml('<p>Text</p><h2>Plain</h2>'), '<p>Text</p><h2>Plain</h2>');
  assert.match(prepareArticleHtml('<h2 id="a">Fees &lt;b&gt; &amp; forms</h2>'), /<a href="#a">Fees &lt;b&gt; &amp; forms<\/a>/);
});

test('dates, languages and JSON-LD', () => {
  assert.equal(dateLabel('2026-11-24'), 'November 24, 2026');
  assert.equal(dateLabel('2026-01-01T00:30:00+13:00'), 'January 1, 2026');
  assert.equal(dateLabel('soon'), '');
  assert.deepEqual(languageAttributes('en-US'), {});
  assert.deepEqual(languageAttributes('es'), { lang: 'es' });
  assert.deepEqual(languageAttributes('he-IL'), { lang: 'he-il', dir: 'rtl' });
  const script = jsonLdScript({ headline: '</script><script>alert(1)' }, 'https://myprogrampartner.com/blog/a');
  assert.ok(!script.includes('<'));
  assert.deepEqual(JSON.parse(script), { headline: '</script><script>alert(1)', url: 'https://myprogrampartner.com/blog/a', mainEntityOfPage: 'https://myprogrampartner.com/blog/a' });
  assert.deepEqual(JSON.parse(jsonLdScript({ url: 'https://example.org/x' }, 'https://example.org/y')), { url: 'https://example.org/x' });
  assert.equal(jsonLdScript({}, 'https://example.org/y'), '');
  assert.equal(jsonLdScript(null, 'https://example.org/y'), '');
});

// A blog folder holding `files` ({ name: article or text }), removed after `use` has run.
function withFolder(files, use) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-blog-'));
  try {
    for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(folder, name), typeof content === 'string' ? content : JSON.stringify(content));
    return use(folder);
  } finally { fs.rmSync(folder, { recursive: true, force: true }); }
}
const article = (n, more = {}) => ({
  slug: `post-${n}`, title: `Post ${n}`, meta_description: `Description ${n}`, published: `2026-11-0${n}`, updated: '2026-11-09',
  read_time: 5, language: 'en', content_html: ARTICLE_HTML, jsonLd: { '@type': 'Article' }, ...more,
});

test('reads every article in the folder, newest first', () => withFolder({
  'post-1.json': article(1), 'post-2.json': article(2, { language: 'ar' }), 'notes.txt': 'not an article',
}, (folder) => {
  const { articles } = loadBlog({ folder });
  assert.deepEqual(articles.map((a) => a.slug), ['post-2', 'post-1']);
  assert.equal(articles[0].dir, 'rtl');
  assert.equal(articles[1].path, '/blog/post-1');
  assert.equal(articles[1].publishedLabel, 'November 1, 2026');
  assert.equal(articles[1].readTime, 5);
  assert.equal(articles[1].description, 'Description 1');
  assert.match(articles[1].html, /Table of contents/);
  assert.doesNotMatch(articles[1].html, /script|onclick/);
  assert.equal(JSON.parse(articles[1].jsonLd).url, 'https://myprogrampartner.com/blog/post-1');
}));

test('no folder or an empty one is an empty blog; a broken article stops the build', () => {
  assert.deepEqual(loadBlog({ folder: path.join(os.tmpdir(), 'pp-no-such-folder') }).articles, []);
  withFolder({}, (folder) => assert.deepEqual(loadBlog({ folder }).articles, []));
  for (const files of [
    { 'post-1.json': '{ not json' },
    { 'post-1.json': article(1, { title: '' }) },
    { 'post-1.json': article(1, { content_html: ' ' }) },
    { 'post-1.json': article(1, { slug: '../escape' }) },
    { 'other.json': article(1) },
  ]) withFolder(files, (folder) => assert.throws(() => loadBlog({ folder })));
});

test('the articles published before the move are still here, at the same addresses', () => {
  const slugs = loadBlog().articles.map((a) => a.slug);
  assert.equal(BLOG_FOLDER, path.join('content', 'blog'));
  for (const slug of ['how-to-write-a-treasurer-report', 'practice-log-templates']) assert.ok(slugs.includes(slug), slug);
});

test('the site has an index, a page per article, links and sitemap entries', async () => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-blog-site-'));
  const read = (p) => fs.readFileSync(path.join(output, p), 'utf8');
  try {
    await run(process.execPath, ['node_modules/@11ty/eleventy/cmd.cjs', '--output=' + output]);
    const index = read('blog/index.html');
    const sitemap = read('sitemap.xml');
    assert.match(read('index.html'), /<a href="\/blog\/">Blog<\/a>/);
    assert.match(sitemap, /<loc>https:\/\/myprogrampartner\.com\/blog\/<\/loc>/);
    for (const a of loadBlog().articles) {
      assert.ok(index.includes(`<h2><a href="${a.path}">`), a.slug);
      assert.ok(!index.includes(a.description), 'no excerpt on the index');
      const post = read(`blog/${a.slug}.html`);
      assert.equal(post.match(/<h1\b/g).length, 1);
      assert.match(post, /<meta property="og:type" content="article">/);
      assert.ok(post.includes(`<link rel="canonical" href="https://myprogrampartner.com${a.path}">`));
      assert.ok(post.includes(`<script type="application/ld+json">${a.jsonLd}</script>`));
      assert.match(post, /<nav class="blog-toc"/);
      assert.ok(sitemap.includes(`<loc>https://myprogrampartner.com${a.path}</loc><lastmod>${a.updated}</lastmod>`));
    }
    assert.ok(!sitemap.includes('.html</loc>'));
    assert.match(read('pricing/index.html'), /<meta property="og:type" content="website">/);
  } finally { fs.rmSync(output, { recursive: true, force: true }); }
});
