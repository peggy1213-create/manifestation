import { expect, test } from '@playwright/test';

/**
 * /styleguide is not linked from the app; it is how a token or component change
 * gets looked at. These tests cover what "looks right" can be checked for
 * automatically: it renders in both modes at both widths, the primary button
 * really is filled with terracotta-strong, and nothing logs an error.
 */
const TERRACOTTA_STRONG = { light: 'rgb(180, 80, 42)', dark: 'rgb(240, 154, 115)' };

for (const scheme of ['light', 'dark'] as const) {
  test(`the styleguide renders in ${scheme} with no console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));

    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/zh-TW/styleguide/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('暖調筆記');
    await expect(page.getByRole('heading', { name: '按鈕' })).toBeVisible();

    // Button text sits on a terracotta-strong fill, never plain terracotta.
    const save = page.getByRole('button', { name: '存下來' }).first();
    await expect(save).toHaveCSS('background-color', TERRACOTTA_STRONG[scheme]);

    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);

    expect(errors).toEqual([]);
  });
}

test('the appearance switch forces dark on a light reader', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/zh-TW/styleguide/');

  await page.getByRole('button', { name: '暗色' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: '存下來' }).first()).toHaveCSS(
    'background-color',
    TERRACOTTA_STRONG.dark,
  );

  await page.getByRole('button', { name: '跟著系統' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark');
});

test('the bottom sheet opens, closes on Escape and gives focus back', async ({ page }) => {
  await page.goto('/zh-TW/styleguide/');

  const open = page.getByRole('button', { name: '寫下今天的足跡' });
  await open.click();

  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('heading', { name: '記下今天' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(open).toBeFocused();
});
