/*
 * Typed access to the site's content. Every word on the home page comes from the JSON files in
 * src/content/ (or the same-named files in $SITE_CONTENT_DIR, see astro.config.mjs): edit those,
 * not the pages. A page here renders what the content says and nothing else.
 */
import site from '@content/site.json';
import home from '@content/home.json';
import projectsJson from '@content/projects.json';
import term from '@content/terminal.json';
import type { TermData } from './terminal';

export interface NavItem {
  label: string;
  href: string;
}
export interface Profile {
  network: string;
  url: string;
}
export interface Site {
  name: string;
  label: string;
  summary: string;
  location?: string;
  announcement?: string;
  nav: NavItem[];
  profiles: Profile[];
}

export type Block =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'p'; text: string }
  | { type: 'links'; items: { label: string; href?: string; repo?: string }[] }
  | { type: 'journey' }
  | { type: 'projects'; count: number };

export interface Row {
  /** Which demo in terminal.json plays beside this section. */
  terminal: string;
  id: string;
  label?: string;
  title?: string;
  blocks: Block[];
}
export interface Home {
  hero: { links: NavItem[] };
  story: Row[];
  try: { label: string; title: string; text: string };
}

export interface Project {
  name: string;
  url: string;
  language?: string;
  /** ISO date, YYYY-MM-DD. */
  updated: string;
  description: string;
}

export const siteInfo = site as Site;
export const homeContent = home as unknown as Home;
export const termData = term as unknown as TermData;
export const projects = (projectsJson as Project[]).slice().sort((a, b) => b.updated.localeCompare(a.updated));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-11-09" -> "9 Nov 2026". */
export function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!m) return y;
  return d ? `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}` : `${MONTHS[Number(m) - 1]} ${y}`;
}

/** Escape text, then turn `code` spans into <code>. The only inline markup content may use. */
export function inline(text: string): string {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc.replace(/`([^`]+)`/g, '<code>$1</code>');
}

export function repoByName(name: string): Project | undefined {
  return projects.find((p) => p.name === name);
}

/** Repos named by a "links" block: shown there, so left out of the "more projects" list. */
export function featuredRepos(rows: Row[]): Set<string> {
  const out = new Set<string>();
  for (const r of rows) for (const b of r.blocks) if (b.type === 'links') for (const i of b.items) if (i.repo) out.add(i.repo);
  return out;
}
