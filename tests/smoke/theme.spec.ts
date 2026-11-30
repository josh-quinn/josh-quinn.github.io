import { expect, test, type Page } from '@playwright/test';

// Theme: dark by default, whatever the OS says; the [ Theme ] switch changes it to light and the
// choice is remembered across pages and reloads (docs/decisions/0009-theme-script.md). Every colour
// token is a light-dark() pair, so the page background is the observable result.
const LIGHT = 'rgb(235, 231, 228)'; // --paper, light
const DARK = 'rgb(22, 25, 29)'; // --paper, dark
const PAGES = ['/', '/_fonts/'];

const bg = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const toggle = (page: Page) => page.getByText('Theme', { exact: true });

for (const os of ['light', 'dark'] as const) {
  test.describe(`OS prefers ${os}`, () => {
    test.use({ colorScheme: os });

    test('is dark by default; light and dark are each remembered across pages and reloads', async ({ page }) => {
      await page.goto('/');
      expect(await bg(page)).toBe(DARK);
      await toggle(page).click();
      expect(await bg(page)).toBe(LIGHT);
      for (const path of [...PAGES, '/']) {
        await page.goto(path);
        expect(await bg(page), path).toBe(LIGHT);
        expect(await page.locator('#theme').isChecked(), path).toBe(true);
      }
      await page.reload();
      expect(await bg(page)).toBe(LIGHT);
      await toggle(page).click();
      for (const path of PAGES) {
        await page.goto(path);
        expect(await bg(page), path).toBe(DARK);
        expect(await page.locator('#theme').isChecked(), path).toBe(false);
      }
    });
  });
}

test('the switch is keyboard operable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('checkbox').focus();
  await page.keyboard.press('Space');
  expect(await bg(page)).toBe(LIGHT);
});

test('the saved theme is applied by a script in <head>, before the body', async ({ browser, request }) => {
  const html = await (await request.get('/')).text();
  expect(html.indexOf("localStorage.getItem('theme')")).toBeGreaterThan(-1);
  expect(html.indexOf("localStorage.getItem('theme')")).toBeLessThan(html.indexOf('<body'));
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => localStorage.setItem('theme', 'light'));
  const page = await ctx.newPage();
  await page.goto('/_fonts/', { waitUntil: 'domcontentloaded' });
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('light');
  await ctx.close();
});

test('with storage blocked the page is still dark and the switch still works for the page', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'light' });
  await ctx.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked');
      },
    });
  });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/');
  expect(await bg(page)).toBe(DARK);
  await toggle(page).click();
  expect(await bg(page)).toBe(LIGHT);
  expect(errors).toEqual([]);
  await ctx.close();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the page is dark and the checkbox still switches it for the page', async ({ page }) => {
    await page.goto('/');
    expect(await bg(page)).toBe(DARK);
    await toggle(page).click();
    expect(await bg(page)).toBe(LIGHT);
  });
});
