import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** The same resolution as `@content/<file>` in astro.config.mjs: SITE_CONTENT_DIR first, then src/content. */
const root = process.cwd();
export const defaultDir = join(root, 'src/content');
export const overrideDir = process.env.SITE_CONTENT_DIR ? resolve(root, process.env.SITE_CONTENT_DIR) : undefined;

export function contentPath(name: string, defaultOnly = false): string {
  const override = !defaultOnly && overrideDir ? join(overrideDir, name) : undefined;
  return override && existsSync(override) ? override : join(defaultDir, name);
}

export function readContentRaw(name: string, defaultOnly = false): string {
  return readFileSync(contentPath(name, defaultOnly), 'utf8');
}

export function readContent<T = unknown>(name: string, defaultOnly = false): T {
  return JSON.parse(readContentRaw(name, defaultOnly)) as T;
}

import type { Home } from '../../src/lib/content';
import { lineText, type Line, type TermData } from '../../src/lib/terminal';

export const termData = (): TermData => readContent<TermData>('terminal.json');
export const homeData = (): Home => readContent<Home>('home.json');
/** The 1-based row of a demo on the home page (the order of home.json "story"). */
export const rowOf = (demo: string): number => homeData().story.findIndex((r) => r.terminal === demo) + 1;
/** The demo that plays a table TUI, and its row. */
export const tuiDemo = (): string => Object.entries(termData().demos).find(([, d]) => d.tableFrames)![0];
export const text = (line: Line): string => lineText(line);
