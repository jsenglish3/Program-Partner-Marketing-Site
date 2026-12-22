// The blog's articles, from content/blog/ (scripts/blog.mjs; README: "Blog"): { articles }. While the folder is
// empty, /blog/ says so and the Blog links stay hidden.
import fs from 'node:fs';
import { loadBlog } from '../../scripts/blog.mjs';

const site = JSON.parse(fs.readFileSync(new URL('./site.json', import.meta.url), 'utf8'));

export default () => loadBlog({ siteUrl: site.url });
