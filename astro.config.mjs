import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

/**
 * Astro does not route files that start with `_`. The font comparison page keeps its
 * `_fonts.astro` name (so it is never mistaken for a content page) and is routed here,
 * at /_fonts/. Nothing links to it.
 */
const fontComparison = {
  name: 'font-comparison-route',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      injectRoute({ pattern: '/_fonts', entrypoint: './src/pages/_fonts.astro' });
    },
  },
};

/**
 * Site content (text, journey, projects, tools) lives in JSON files, not in pages. `@content/<file>`
 * resolves to `$SITE_CONTENT_DIR/<file>` when that file exists, else to the committed file in
 * src/content/. So a draft, or the fictional sample in tests/fixtures/sample-content/, can replace
 * any of the files without touching the repo's tracked content, and nothing else changes.
 */
const root = fileURLToPath(new URL('.', import.meta.url));
const defaultDir = resolve(root, 'src/content');
const overrideDir = process.env.SITE_CONTENT_DIR ? resolve(root, process.env.SITE_CONTENT_DIR) : undefined;
const contentFile = (name) => {
  const override = overrideDir && resolve(overrideDir, name);
  return override && existsSync(override) ? override : resolve(defaultDir, name);
};
const siteContent = {
  name: 'site-content',
  enforce: 'pre', // before the tsconfig `paths` alias, which would resolve @content/* to src/content
  resolveId(id) {
    return id.startsWith('@content/') ? contentFile(id.slice('@content/'.length)) : null;
  },
};

export default defineConfig({
  vite: {
    plugins: [siteContent],
    server: { fs: { allow: [root, ...(overrideDir ? [overrideDir] : [])] } },
  },
  site: 'https://josh-quinn.github.io',
  output: 'static',
  integrations: [fontComparison],
});
