import { expect, test } from '@playwright/test';

/** The two promises the footer makes on every page. */
const footer = {
  'zh-TW': ['這是自我練習工具，不是心理治療', '你的資料只存在這台裝置上'],
  en: ['A self-practice tool, not therapy', 'Your writing stays on this device'],
};

test('the bottom tab bar reaches all three places and marks where you are', async ({ page }) => {
  await page.goto('/zh-TW/today/');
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
    for (const path of ['', 'today/', 'board/', 'jars/', 'new/', 'privacy/', 'settings/']) {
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
  await page.goto('/zh-TW/today/');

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

test('every control that can be pressed says so under the pointer', async ({ page }) => {
  // Tailwind v4 gives buttons `cursor: default`, which reads as inert — the
  // first thing anyone tries on a new page is hovering the obvious button.
  await page.goto('/zh-TW/styleguide/');

  for (const name of ['存下來', '先不要', '改一下', '寫下今天的足跡', '暗色']) {
    const control = page.getByRole('button', { name }).first();
    await expect(control, `${name} should look pressable`).toHaveCSS('cursor', 'pointer');
  }

  // A disabled button says the opposite, and links keep the browser default.
  await expect(page.getByRole('button', { name: '還不能存' })).toHaveCSS('cursor', 'not-allowed');
  await expect(
    page.getByRole('navigation', { name: '主要導覽' }).getByRole('link', { name: '顯化板' }),
  ).toHaveCSS('cursor', 'pointer');
});
