import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
test.use({ colorScheme: 'dark', reducedMotion: 'reduce' });
test('dark axe', async ({ page }) => {
  await page.goto('/');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
});
