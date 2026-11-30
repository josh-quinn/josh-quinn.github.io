import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

// SITE_CONTENT_DIR: a file in that folder replaces the committed file of the same name; a file left out falls
// back to src/content. Proven with a real build into a temporary folder, because the override works through a
// bundler plugin (astro.config.mjs) and only a build shows whether it really wins.
const dir = mkdtempSync(join(tmpdir(), 'site-content-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('SITE_CONTENT_DIR', () => {
  it('uses the files it has and falls back to the committed default for the rest', () => {
    writeFileSync(
      join(dir, 'site.json'),
      JSON.stringify({ name: 'Override Probe', label: 'Probe label', summary: 'Probe summary.', nav: [], profiles: [] }),
    );
    const out = join(dir, 'out');
    execFileSync('npx', ['astro', 'build', '--outDir', out], {
      cwd: process.cwd(),
      env: { ...process.env, SITE_CONTENT_DIR: dir, AI_AGENT: '', CLAUDECODE: '' },
      stdio: 'pipe',
    });
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    expect(html).toContain('Override Probe'); // site.json came from the override
    expect(html).toContain('Probe summary.');
    expect(html).toContain('Probe label');
    expect(html).not.toContain('professional diver'); // and not the committed site.json summary
    expect(html).toContain('My journey so far'); // home.json fell back to the committed default
    expect(html).toContain('jq-skills'); // so did terminal.json and projects.json
  }, 120_000);
});
