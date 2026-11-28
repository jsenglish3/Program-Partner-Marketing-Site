import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Honor Band's front door is /honorband in the app (school networks block new
// subdomains). Its marketing page sends sign-in there; every other page keeps
// the app's own sign-in.
test('the Honor Band page signs in at /honorband and other pages keep the app root', () => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-honorband-'));
  try {
    execFileSync(process.execPath, ['node_modules/@11ty/eleventy/cmd.cjs', '--output=' + output], { stdio: 'pipe' });
    const page = (url) => fs.readFileSync(path.join(output, url, 'index.html'), 'utf8');
    const signIns = (html) => [...html.matchAll(/<a href="([^"]+)" class="(?:login-link|strong)">/g)].map((m) => m[1]).filter((h) => h.startsWith('https://app.'));

    const honorBand = page('honor-band');
    assert.deepEqual(signIns(honorBand), ['https://app.myprogrampartner.com/honorband', 'https://app.myprogrampartner.com/honorband']);
    assert.match(honorBand, /Where do judges, directors and organizers sign in\?/);

    for (const url of ['', 'pricing', 'directors']) {
      assert.deepEqual(signIns(page(url)), ['https://app.myprogrampartner.com', 'https://app.myprogrampartner.com'], url || 'home');
    }
  } finally {
    fs.rmSync(output, { recursive: true, force: true });
  }
});
