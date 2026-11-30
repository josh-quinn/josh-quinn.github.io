import { expect, test, type Page } from '@playwright/test';

// The theme switch is a CSS-only checkbox: it flips color-scheme, and every colour token is a
// light-dark() pair. So the page background is the observable result.
const LIGHT = 'rgb(235, 231, 228)'; // --paper, light
const DARK = 'rgb(22, 25, 29)'; // --paper, dark

const bg = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

for (const [os, start, flipped] of [
  ['light', LIGHT, DARK],
  ['dark', DARK, LIGHT],
] as const) {
  test.describe(`OS prefers ${os}`, () => {
    test.use({ colorScheme: os });

    test(`starts ${os}, the switch flips it and back`, async ({ page }) => {
      await page.goto('/');
      expect(await bg(page)).toBe(start);
      await page.getByText('Theme', { exact: true }).click();
      expect(await bg(page)).toBe(flipped);
      await page.getByText('Theme', { exact: true }).click();
      expect(await bg(page)).toBe(start);
    });
  });
}

test('the switch is keyboard operable and ships no script', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('checkbox').focus();
  await page.keyboard.press('Space');
  expect(await bg(page)).toBe(DARK);
  expect(await page.locator('script').count()).toBe(0);
});
