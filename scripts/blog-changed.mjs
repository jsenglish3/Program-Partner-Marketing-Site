// .github/workflows/blog-check.yml still runs this. The articles are in content/blog/ since December 2026, so merging
// one deploys it and there is nothing to ask: the answer is always false. Delete this file together with the
// workflow's "blog" step, and the HEYCATCH_API_KEY lines in that workflow and deploy.yml.
import fs from 'node:fs';

console.log('Blog changed: false (the articles are in this repository)');
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'changed=false\n');
