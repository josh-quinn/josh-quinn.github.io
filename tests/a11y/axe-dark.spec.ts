import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { htmlFiles, urlPathOf } from '../helpers/dist';

// Contrast and the rest, in both themes: dark is the default, and the switch gives light.
test.use({ reducedMotion: 'reduce' });

for (const path of htmlFiles().map((f) => urlPathOf(f))) {
  for (const theme of ['dark', 'light'] as const) {
    test(`no axe violations on ${path} in ${theme}`, async ({ page }) => {
      await page.goto(path);
      if (theme === 'light') await page.getByText('Theme', { exact: true }).click();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  }
}
