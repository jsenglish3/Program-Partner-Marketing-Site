// The blog: the articles in content/blog/, one JSON file each, turned into /blog/ and /blog/<slug> (README: "Blog").
// They were written in HeyCatch and kept here when that subscription ended (December 2026). Nothing is fetched.
import fs from 'node:fs';
import path from 'node:path';
import xss from 'xss';

export const BLOG_FOLDER = path.join('content', 'blog');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const RTL = new Set(['ar', 'he', 'fa', 'ur']);

// ---- Article HTML ----------------------------------------------------------------------------------------------
// Articles come from outside tools, so only the elements and attributes below survive. Scripts, styles, frames,
// forms, event handlers, inline styles, classes and javascript: addresses do not.
const HEADING = ['id'];
const ALLOWED = {
  h2: HEADING, h3: HEADING, h4: HEADING, h5: [], h6: [], p: [], br: [], hr: [],
  ul: [], ol: ['start'], li: [], dl: [], dt: [], dd: [],
  a: ['href', 'title'], strong: [], b: [], em: [], i: [], u: [], s: [], mark: [], small: [], sup: [], sub: [],
  blockquote: [], code: [], pre: [], kbd: [],
  table: [], caption: [], thead: [], tbody: [], tfoot: [], tr: [], th: ['colspan', 'rowspan', 'scope'], td: ['colspan', 'rowspan'],
  section: ['id'], div: [], span: [], figure: [], figcaption: [], img: ['src', 'alt', 'width', 'height'], details: [], summary: [],
};
// Elements whose text goes too, not only the tags.
const DROPPED_WITH_CONTENT = ['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'svg', 'math', 'form', 'textarea', 'select', 'button', 'title', 'head'];
// An id that can be a link target and needs no escaping inside quotes.
const SAFE_ID = /^[A-Za-z][\w:.-]{0,120}$/;
const XSS_OPTIONS = {
  whiteList: ALLOWED,
  stripIgnoreTagBody: DROPPED_WITH_CONTENT,
  allowCommentTag: false,
  css: false, // no style attribute is allowed at all
  // Any other element loses its tags and keeps its text. The page title is the only <h1>, so one in the article becomes an <h2>.
  onIgnoreTag: (tag, html) => (tag !== 'h1' ? '' : html.startsWith('</') ? '</h2>' : '<h2>'),
  onTagAttr: (_tag, name, value) => (name !== 'id' ? undefined : SAFE_ID.test(value) ? `id="${value}"` : ''),
};

export function sanitizeArticleHtml(html) {
  return xss(String(html ?? ''), XSS_OPTIONS);
}

const H2 = /<h2\b([^>]*)>([\s\S]*?)<\/h2>/g;
const ID_ATTR = /\bid="([^"]+)"/;
const headingText = (inner) => inner.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

// One entry per <h2> with an id, except the FAQ's. Reads sanitised HTML only (attributes are always name="value").
export function articleTableOfContents(sanitizedHtml) {
  const entries = [];
  for (const match of sanitizedHtml.matchAll(H2)) {
    const id = ID_ATTR.exec(match[1])?.[1];
    if (!id || id === 'faq') continue;
    const label = headingText(match[2]);
    if (label) entries.push({ id, label });
  }
  return entries;
}

// Where the Key takeaways list ends, or -1 when the article has none.
function endOfKeyTakeaways(html) {
  for (const match of html.matchAll(H2)) {
    const id = ID_ATTR.exec(match[1])?.[1] ?? '';
    if (!/takeaway/i.test(id) && !/key takeaways/i.test(headingText(match[2]))) continue;
    const after = match.index + match[0].length;
    const next = html.indexOf('<h2', after);
    const listEnd = /<\/(?:ul|ol)>/.exec(html.slice(after, next === -1 ? undefined : next));
    return listEnd ? after + listEnd.index + listEnd[0].length : -1;
  }
  return -1;
}

// Sanitised, with the "Table of contents" after the Key takeaways list, or first when there are no takeaways.
// An article with no linkable headings gets none.
export function prepareArticleHtml(contentHtml) {
  const html = sanitizeArticleHtml(contentHtml);
  const entries = articleTableOfContents(html);
  if (!entries.length) return html;
  const toc = `<nav class="blog-toc" aria-labelledby="blog-toc-h"><h2 id="blog-toc-h">Table of contents</h2><ul>${entries
    .map((e) => `<li><a href="#${e.id}">${e.label}</a></li>`)
    .join('')}</ul></nav>`;
  const at = endOfKeyTakeaways(html);
  return at === -1 ? toc + html : html.slice(0, at) + toc + html.slice(at);
}

// ---- Shapes ----------------------------------------------------------------------------------------------------
const text = (v) => (typeof v === 'string' ? v : '');
const isRecord = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const DAY = /^(\d{4})-(\d{2})-(\d{2})/;

// "2026-11-24" as "November 24, 2026": a calendar day, the same wherever the build runs.
export function dateLabel(day) {
  const m = DAY.exec(String(day || ''));
  const month = m && MONTHS[Number(m[2]) - 1];
  return month ? `${month} ${Number(m[3])}, ${m[1]}` : '';
}

export function languageAttributes(language, siteLanguage = 'en') {
  const lang = String(language || '').trim().toLowerCase();
  const primary = lang.split(/[-_]/)[0];
  if (!lang || primary === siteLanguage) return {};
  return RTL.has(primary) ? { lang, dir: 'rtl' } : { lang };
}

// JSON-LD for a <script>: the article's own object; with no url of its own it gets the page's canonical address.
// "<" is written as < so nothing in an article can close the script element.
export function jsonLdScript(jsonLd, canonicalUrl) {
  if (!isRecord(jsonLd) || !Object.keys(jsonLd).length) return '';
  const hasUrl = typeof jsonLd.url === 'string' && jsonLd.url.length > 0;
  const data = hasUrl ? jsonLd : { ...jsonLd, url: canonicalUrl, mainEntityOfPage: canonicalUrl };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function toSummary(raw) {
  if (!isRecord(raw)) return null;
  const slug = text(raw.slug).trim();
  const title = text(raw.title).trim();
  // A slug becomes a file name, so it can't hold a slash or start with a dot.
  if (!slug || !title || /[\\/]/.test(slug) || slug.startsWith('.')) return null;
  const readTime = Number(raw.read_time);
  const published = (text(raw.published) || text(raw.published_at)).slice(0, 10);
  const updated = (text(raw.updated) || text(raw.updated_at)).slice(0, 10);
  return {
    slug,
    path: `/blog/${encodeURIComponent(slug)}`,
    title,
    published: DAY.test(published) ? published : '',
    updated: DAY.test(updated) ? updated : '',
    publishedLabel: dateLabel(published),
    readTime: Number.isFinite(readTime) && readTime > 0 ? Math.round(readTime) : null,
    language: text(raw.language),
  };
}

// ---- The folder ------------------------------------------------------------------------------------------------
// The blog for this build, newest first. A file that can't be read or is missing its slug, title or text stops the
// build, so an article is never dropped from the live site by accident.
export function loadBlog({ siteUrl = 'https://myprogrampartner.com', folder = BLOG_FOLDER } = {}) {
  const files = fs.existsSync(folder) ? fs.readdirSync(folder).filter((f) => f.endsWith('.json')).sort() : [];
  const articles = files.map((file) => {
    const raw = JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
    const summary = toSummary(raw);
    if (!summary || !text(raw.content_html).trim()) throw new Error(`[blog] ${file} needs a slug, a title and content_html.`);
    if (file !== `${summary.slug}.json`) throw new Error(`[blog] ${file} must be named after its slug, ${summary.slug}.json.`);
    return {
      ...summary,
      ...languageAttributes(summary.language),
      description: text(raw.meta_description),
      html: prepareArticleHtml(raw.content_html),
      jsonLd: jsonLdScript(raw.jsonLd, siteUrl + summary.path),
    };
  });
  articles.sort((a, b) => b.published.localeCompare(a.published));
  return { articles };
}
