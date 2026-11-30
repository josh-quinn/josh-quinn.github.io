import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSession, lineText, type TermData } from '../../../src/lib/terminal';
import { renderRuns, SCENE_H, SCENE_W } from '../../../src/lib/pixels';
import type { Home, Project, Site } from '../../../src/lib/content';
import { assertNoPrivateData } from '../../privacy/patterns';
import { readContent, readContentRaw } from '../../helpers/content';

// Contract for the site's content files. Runs on the ACTIVE content: the fictional defaults, or your
// real files when SITE_CONTENT_DIR is set (SITE_CONTENT_DIR=.private/content npm run test:unit).
const site = readContent<Site>('site.json');
const home = readContent<Home>('home.json');
const projects = readContent<Project[]>('projects.json');
const data = readContent<TermData>('terminal.json');

describe('site.json', () => {
  it('has the page header and footer fields', () => {
    for (const k of ['name', 'label', 'summary'] as const) expect(site[k], k).toMatch(/\S/);
    expect(Array.isArray(site.nav)).toBe(true);
    expect(Array.isArray(site.profiles)).toBe(true);
    for (const n of site.nav) expect(n.href).toMatch(/^\//);
    for (const p of site.profiles) expect(p.url).toMatch(/^https:\/\//);
  });
});

describe('home.json', () => {
  it('has unique section ids, each beside a demo that exists', () => {
    const ids = home.story.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(home.story.length).toBeGreaterThan(0);
    for (const r of home.story) expect(data.demos[r.terminal], `${r.id} -> ${r.terminal}`).toBeDefined();
    expect(new Set(home.story.map((r) => r.terminal)).size).toBe(home.story.length);
  });

  it('uses only known block types, and every repo link names a project', () => {
    const names = new Set(projects.map((p) => p.name));
    for (const r of home.story)
      for (const b of r.blocks) {
        expect(['heading', 'p', 'links', 'journey', 'projects']).toContain(b.type);
        if (b.type === 'links') for (const i of b.items) expect(i.href ?? names.has(i.repo ?? ''), i.label).toBeTruthy();
      }
  });

  it('only shows the journey list beside a journey demo', () => {
    for (const r of home.story) if (r.blocks.some((b) => b.type === 'journey')) expect(r.terminal).toBe('journey');
  });

  it('has the try-it section and a try demo', () => {
    expect(home.try.title).toMatch(/\S/);
    expect(data.demos.try.steps.length).toBeGreaterThan(0);
  });
});

describe('projects.json', () => {
  it('lists repos with a name, an https url, a date and a description field', () => {
    expect(projects.length).toBeGreaterThan(0);
    for (const p of projects) {
      expect(p.name).toMatch(/\S/);
      expect(p.url).toMatch(/^https:\/\//);
      expect(p.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(typeof p.description).toBe('string');
    }
  });
});

describe('terminal.json', () => {
  it('draws every journey scene as a valid 24x18 map with alt text', () => {
    expect(data.journey.scenes.length).toBeGreaterThan(0);
    for (const s of data.journey.scenes) {
      expect(s.map, s.id).toHaveLength(SCENE_H);
      for (const row of s.map) expect(row).toHaveLength(SCENE_W);
      expect(() => renderRuns(s)).not.toThrow();
      expect(s.alt.length).toBeGreaterThan(10);
      expect(s.caption).toMatch(/\S/);
    }
  });

  it('runs every demo step without "command not found"', () => {
    const session = createSession(data);
    for (const [name, d] of Object.entries(data.demos))
      for (const step of d.steps) {
        const out = session.run(step.cmd, { record: false });
        const text = out.kind === 'lines' ? out.lines.map(lineText).join('\n') : out.kind;
        expect(text, `${name}: ${step.cmd}`).not.toMatch(/command not found/);
      }
  });

  it('gives every table-TUI demo a tool with frames, one selected row per frame', () => {
    for (const [name, d] of Object.entries(data.demos)) {
      if (!d.tableFrames) continue;
      const frames = data.tools?.[d.tableFrames]?.frames ?? [];
      expect(frames.length, name).toBeGreaterThan(1);
      for (const f of frames) expect(f.rows.filter((r) => r.selected), name).toHaveLength(1);
    }
  });
});

describe('the committed content in src/content', () => {
  const files = ['site.json', 'home.json', 'projects.json', 'terminal.json'];

  it('holds no private data: no contact details, and none of the local forbidden terms', () => {
    for (const f of files) expect(() => assertNoPrivateData(readContentRaw(f, true)), f).not.toThrow();
  });
});

describe('the fictional sample in tests/fixtures/sample-content', () => {
  it('fits the same contract (SITE_CONTENT_DIR=tests/fixtures/sample-content npm run test:unit)', () => {
    const sample = (n: string) => JSON.parse(readFileSync(join(process.cwd(), 'tests/fixtures/sample-content', n), 'utf8'));
    expect(sample('terminal.json').meta.placeholder).toBe(true);
    for (const f of ['site.json', 'home.json', 'projects.json', 'terminal.json']) expect(() => assertNoPrivateData(JSON.stringify(sample(f))), f).not.toThrow();
  });
});
