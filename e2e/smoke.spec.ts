import { expect, test } from '@playwright/test';

test('the placeholder page greets in zh-TW', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('顯化。即將開始。');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
  expect(errors).toEqual([]);
});
