import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { distDir, htmlFiles, urlPathOf } from '../helpers/dist';

// DESIGN.md: technical paper, islands, CSS-only motion (none under reduced motion).
// Client JS policy (docs/decisions/0008-home-terminal-js.md, amended by 0009-theme-script.md):
// every page may carry the tiny inline theme script (it only reads and writes the saved theme);
// only the home page may also ship one first-party module script, for the terminal.

/**
 * Inspect built HTML through a real DOM (a context with JavaScript disabled, so nothing in the
 * page can run). Regexes over markup are evadable (`<a/onclick=x>`, a `>` inside a value).
 */
type Findings = { scripts: { type: string; src: string; inline: boolean; text: string }[]; problems: string[] };

async function inspect(page: Page, html: string): Promise<Findings> {
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  return page.evaluate(() => {
    const problems: string[] = [];
    const scripts: { type: string; src: string; inline: boolean; text: string }[] = [];
    // Browsers drop tab, CR and LF anywhere in a URL and trim leading C0 controls and spaces.
    const normalise = (v: string) => v.replace(/[\t\n\r]/g, '').replace(/^[\x00-\x20]+/, '');
    const scan = (root: Document | DocumentFragment) => {
      for (const s of root.querySelectorAll('script')) {
        scripts.push({
          type: s.getAttribute('type') ?? '',
          src: s.getAttribute('src') ?? '',
          inline: !s.hasAttribute('src'),
          text: s.textContent ?? '',
        });
      }
      for (const el of root.querySelectorAll('*')) {
        for (const name of el.getAttributeNames()) {
          if (/^on/i.test(name)) problems.push(`<${el.localName}> has event-handler attribute ${name}`);
          // Any attribute, not a fixed list (href, xlink:href, action, formaction, src, data, ...).
          if (/^javascript:/i.test(normalise(el.getAttribute(name) ?? ''))) {
            problems.push(`<${el.localName} ${name}> is a javascript: URL`);
          }
        }
        if (el.localName === 'iframe' && el.hasAttribute('srcdoc')) problems.push('iframe with srcdoc');
        if (el.localName === 'base' && /^\s*(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(el.getAttribute('href') ?? '')) {
          problems.push('<base href> points off-site');
        }
        if (el instanceof HTMLTemplateElement) scan(el.content);
      }
    };
    scan(document);
    return { scripts, problems };
  });
}

test.describe('client JavaScript policy', () => {
  // JS disabled: setContent parses the markup without executing anything in it.
  test.use({ javaScriptEnabled: false });

  // The theme script: inline, classic, self-contained, and about the saved theme only.
  const isThemeScript = (x: { type: string; inline: boolean; text: string }) =>
    x.inline &&
    x.type === '' &&
    /localStorage/.test(x.text) &&
    !/https?:|\/\/\w|\bimport\b|\bfetch\b|XMLHttpRequest|WebSocket|sendBeacon|\beval\b|document\.write|new Function/.test(x.text);

  test('no built page except the home page ships client JavaScript beyond the theme script', async ({ page }) => {
    const files = htmlFiles();
    expect(files.length).toBeGreaterThan(0);
    const others = files.filter((f) => urlPathOf(f) !== '/');
    expect(others.length).toBeGreaterThan(0);
    for (const f of others) {
      const { scripts, problems } = await inspect(page, readFileSync(f, 'utf8'));
      expect(scripts.filter((x) => !isThemeScript(x)), `${f} has a script that is not the theme script`).toEqual([]);
      expect(scripts.length, `${f}: at most the head script and the switch script`).toBeLessThanOrEqual(2);
      expect(problems, f).toEqual([]);
    }
  });

  test('the home page ships the theme script and at most one first-party module script', async ({ page }) => {
    const home = htmlFiles().find((f) => urlPathOf(f) === '/');
    expect(home, 'dist/index.html is built').toBeTruthy();
    const { scripts: all, problems } = await inspect(page, readFileSync(home!, 'utf8'));
    const scripts = all.filter((x) => !isThemeScript(x));
    expect(all.length - scripts.length, 'the two theme scripts').toBeLessThanOrEqual(2);
    expect(scripts.length, 'at most one other <script> on the home page').toBeLessThanOrEqual(1);
    for (const s of scripts) {
      expect(s.type, 'the only script is type="module"').toBe('module');
      // Astro may inline a small module (no src) or emit /_astro/*.js. A src must be first-party:
      // no scheme and no protocol-relative "//" prefix.
      if (!s.inline) expect(s.src, 'module src is first-party').not.toMatch(/^\s*(?:[a-z][a-z0-9+.-]*:|\/\/)/i);
      // An inline module must not reach off-site: no URL scheme, no "//" import, no dynamic import().
      else expect(s.text, 'inline module is self-contained').not.toMatch(/https?:|\bimport\s*\(|\b(?:import|from)\s*["']\s*\/\//i);
    }
    expect(problems, 'home page').toEqual([]);
  });

  test('built JavaScript files live only under the Astro assets directory', () => {
    const stray: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.m?js$/i.test(e.name) && !relative(distDir, full).startsWith('_astro' + sep)) stray.push(full);
      }
    };
    walk(distDir);
    expect(stray).toEqual([]);
  });
});

test.describe('home page', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('sits on a fixed technical-paper grid with a vignette', async ({ page }) => {
    await page.goto('/');
    const layer = await page.evaluate(() => {
      const b = getComputedStyle(document.body, '::before');
      const a = getComputedStyle(document.body, '::after');
      return { position: b.position, grid: b.backgroundImage, vignette: a.backgroundImage, afterPosition: a.position };
    });
    expect(layer.position).toBe('fixed');
    expect(layer.grid.match(/linear-gradient/g)?.length ?? 0).toBeGreaterThanOrEqual(4);
    expect(layer.afterPosition).toBe('fixed');
    expect(layer.vignette).toMatch(/gradient/);
  });

  test('has islands: bordered raised panels without drop shadows', async ({ page }) => {
    await page.goto('/');
    const islands = page.locator('.island');
    expect(await islands.count()).toBeGreaterThanOrEqual(1);
    const s = await islands.first().evaluate((el) => {
      const c = getComputedStyle(el);
      return { shadow: c.boxShadow, border: c.borderTopWidth, style: c.borderTopStyle };
    });
    expect(s.shadow).toBe('none');
    expect(s.border).toBe('1px');
    expect(s.style).toBe('solid');
  });

  test('body text is about 1rem (18px) and the display heading 1.75-2x that', async ({ page }) => {
    await page.goto('/');
    const sizes = await page.evaluate(() => ({
      body: parseFloat(getComputedStyle(document.querySelector('main p')!).fontSize),
      h1: parseFloat(getComputedStyle(document.querySelector('h1')!).fontSize),
      h1Style: getComputedStyle(document.querySelector('h1')!).fontStyle,
    }));
    expect(sizes.body).toBeGreaterThanOrEqual(16);
    expect(sizes.body).toBeLessThanOrEqual(18.5);
    expect(sizes.h1 / sizes.body).toBeGreaterThanOrEqual(1.75);
    expect(sizes.h1 / sizes.body).toBeLessThanOrEqual(2.05);
    expect(sizes.h1Style).toBe('italic');
  });

  test('animates the opening lines, the heading, the panels and a terminal cursor', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const names = await page.evaluate(() =>
      ['.reveal', 'h1', '.island', '.cursor', '.term.is-playing .t-screen'].map((sel) => {
        const el = document.querySelector(sel);
        return el ? getComputedStyle(el).animationName : 'missing';
      }),
    );
    for (const n of names) expect(n).not.toMatch(/^(none|missing)$/);
    // The cursor blinks forever; the others play once.
    const cursor = await page.locator('.cursor').evaluate((el) => getComputedStyle(el).animationIterationCount);
    expect(cursor).toBe('infinite');
  });

  test('opens with a thin full-width italic announcement bar', async ({ page }) => {
    await page.goto('/');
    const bar = await page.evaluate(() => {
      const el = document.body.firstElementChild!;
      const c = getComputedStyle(el);
      return {
        cls: el.className,
        width: el.getBoundingClientRect().width,
        height: el.getBoundingClientRect().height,
        viewport: document.documentElement.clientWidth,
        style: c.fontStyle,
        family: c.fontFamily,
        border: c.borderBottomWidth + ' ' + c.borderBottomStyle,
      };
    });
    expect(bar.cls).toContain('announce');
    expect(bar.width).toBe(bar.viewport);
    expect(bar.height).toBeLessThanOrEqual(48);
    expect(bar.style).toBe('italic');
    expect(bar.family).toContain('Newsreader');
    expect(bar.border).toBe('1px solid');
  });

  test('has a mono nav bar: uppercase, tracked Departure Mono links over a hairline', async ({ page }) => {
    await page.goto('/');
    const bar = page.locator('header.navbar');
    await expect(bar).toHaveCount(1);
    const s = await bar.evaluate((el) => {
      const a = getComputedStyle(el.querySelector('a')!);
      const c = getComputedStyle(el);
      return { family: a.fontFamily, transform: a.textTransform, tracking: parseFloat(a.letterSpacing), border: c.borderBottomWidth + ' ' + c.borderBottomStyle };
    });
    expect(s.family).toContain('Departure Mono');
    expect(s.transform).toBe('uppercase');
    expect(s.tracking).toBeGreaterThan(0);
    expect(s.border).toBe('1px solid');
    // Only links to built pages (lychee runs offline on every task).
    for (const href of await bar.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) expect(href).toBe('/');
  });

  test('has a bracket link: mono, uppercase, hairline border, faint raised fill, brackets outside its name', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('a.bracket').first();
    await expect(link).toHaveCount(1);
    const s = await link.evaluate((el) => {
      const c = getComputedStyle(el);
      return {
        family: c.fontFamily,
        transform: c.textTransform,
        border: c.borderTopWidth + ' ' + c.borderTopStyle,
        fill: c.backgroundColor,
        paper: getComputedStyle(document.documentElement).backgroundColor,
        shadow: c.boxShadow,
        before: getComputedStyle(el, '::before').content,
        after: getComputedStyle(el, '::after').content,
        text: el.textContent ?? '',
      };
    });
    expect(s.family).toContain('Departure Mono');
    expect(s.transform).toBe('uppercase');
    expect(s.border).toBe('1px solid');
    expect(s.fill).not.toBe('rgba(0, 0, 0, 0)');
    expect(s.fill).not.toBe(s.paper);
    expect(s.shadow).toBe('none');
    expect(s.before).toContain('[');
    expect(s.after).toContain(']');
    // The brackets are decoration: the link's accessible name is its text alone.
    await expect(page.getByRole('link', { name: s.text.trim(), exact: true })).toHaveCount(1);
  });

  test('lays out a two-column split with a sticky media island', async ({ page }) => {
    await page.goto('/');
    const s = await page.evaluate(() => {
      const split = document.querySelector('.split')!;
      const media = split.querySelector('.split-media .island')!;
      const prose = split.querySelector('.split-prose')!;
      return {
        columns: getComputedStyle(split).gridTemplateColumns.split(' ').length,
        position: getComputedStyle(media).position,
        mediaLeft: media.getBoundingClientRect().left,
        proseLeft: prose.getBoundingClientRect().left,
        captions: !!media.querySelector('.island-bar .label') && !!media.querySelector('.island-foot .label'),
        h2: [...split.querySelectorAll('.split-prose h2')].map((h) => ({ style: getComputedStyle(h).fontStyle, size: parseFloat(getComputedStyle(h).fontSize) })),
        body: parseFloat(getComputedStyle(document.body).fontSize),
        h1: parseFloat(getComputedStyle(document.querySelector('h1')!).fontSize),
      };
    });
    expect(s.columns).toBe(2);
    expect(s.position).toBe('sticky');
    expect(s.mediaLeft).toBeLessThan(s.proseLeft);
    expect(s.captions).toBe(true);
    expect(s.h2.length).toBeGreaterThanOrEqual(2);
    for (const h of s.h2) {
      expect(h.style).toBe('italic');
      expect(h.size / s.body).toBeGreaterThanOrEqual(1.75);
      // The page h1 is never smaller than a section heading.
      expect(h.size).toBeLessThanOrEqual(s.h1);
    }
  });

  test('has no motion at all under prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const animated = await page.evaluate(() =>
      [...document.querySelectorAll('*')].filter((el) => getComputedStyle(el).animationName !== 'none').map((el) => el.tagName + '.' + el.className),
    );
    expect(animated).toEqual([]);
    // No transitions are declared either (links and bracket links fade only with motion allowed).
    const transitioned = await page.evaluate(() =>
      [...document.querySelectorAll('*')].filter((el) => getComputedStyle(el).transitionProperty !== 'all').map((el) => el.tagName + '.' + el.className),
    );
    expect(transitioned).toEqual([]);
  });
});

test.describe('home page at 390px', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('stacks the split into one column without sideways scrolling', async ({ page }) => {
    await page.goto('/');
    const s = await page.evaluate(() => ({
      columns: getComputedStyle(document.querySelector('.split')!).gridTemplateColumns.split(' ').length,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    }));
    expect(s.columns).toBe(1);
    expect(s.overflow).toBe(false);
  });
});
