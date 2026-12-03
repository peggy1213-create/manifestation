import { expect, test } from '@playwright/test';

/** The two promises the footer makes on every page. */
const footer = {
  'zh-TW': ['這是自我練習工具，不是心理治療', '你的資料只存在這台裝置上'],
  en: ['A self-practice tool, not therapy', 'Your writing stays on this device'],
};

test('the bottom tab bar reaches all three places and marks where you are', async ({ page }) => {
  await page.goto('/zh-TW/');
  const tabs = page.getByRole('navigation', { name: '主要導覽' });

  await expect(tabs.getByRole('link', { name: '今天' })).toHaveAttribute('aria-current', 'page');

  await tabs.getByRole('link', { name: '顯化板' }).click();
  await expect(page).toHaveURL(/\/zh-TW\/board\/$/);
  await expect(tabs.getByRole('link', { name: '顯化板' })).toHaveAttribute('aria-current', 'page');
  await expect(tabs.getByRole('link', { name: '今天' })).not.toHaveAttribute(
    'aria-current',
    'page',
  );

  await tabs.getByRole('link', { name: '罐子架' }).click();
  await expect(page).toHaveURL(/\/zh-TW\/jars\/$/);
  await expect(tabs.getByRole('link', { name: '罐子架' })).toHaveAttribute('aria-current', 'page');
});

for (const [locale, lines] of Object.entries(footer)) {
  test(`the footer lines are on every page (${locale})`, async ({ page }) => {
    for (const path of ['', 'board/', 'jars/']) {
      await page.goto(`/${locale}/${path}`);
      for (const line of lines) {
        await expect(page.getByText(line, { exact: true })).toBeVisible();
      }
    }
  });
}

test('every tab target is at least 44px tall and the page never scrolls sideways', async ({
  page,
}) => {
  await page.goto('/zh-TW/');

  for (const link of await page
    .getByRole('navigation', { name: '主要導覽' })
    .getByRole('link')
    .all()) {
    const box = await link.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});
