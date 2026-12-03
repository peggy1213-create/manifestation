import { expect, test } from '@playwright/test';

const pages = [
  { path: '/zh-TW/', lang: 'zh-TW', headline: '顯化。即將開始。' },
  { path: '/en/', lang: 'en', headline: 'Your path. Starting soon.' },
];

for (const { path, lang, headline } of pages) {
  test(`${lang} placeholder page renders`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto(path);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(headline);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    expect(errors).toEqual([]);
  });
}

test('the language switcher moves between the two trees', async ({ page }) => {
  await page.goto('/zh-TW/');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.getByRole('link', { name: '繁體中文' }).click();
  await expect(page).toHaveURL(/\/zh-TW\/$/);
});

test('/ sends an English browser to the English tree', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-GB' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/en\/$/);
  await context.close();
});

test('/ sends a Chinese browser to the zh-TW tree', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'zh-TW' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/zh-TW\/$/);
  await context.close();
});

const zones = ['Asia/Taipei', 'America/Sao_Paulo', 'Europe/Berlin'];

for (const timezoneId of zones) {
  test(`dates are read in the viewer's own zone (${timezoneId})`, async ({ browser }) => {
    const context = await browser.newContext({ timezoneId });
    const page = await context.newPage();
    await page.goto('/en/');

    // The prerendered HTML is identical for everyone, so the zone can only
    // arrive from the browser after mount.
    await expect(page.locator('body')).toHaveAttribute('data-time-zone', timezoneId);

    // And it is the zone the 66-day path would count days in.
    const today = await page.evaluate(() => new Intl.DateTimeFormat().resolvedOptions().timeZone);
    expect(today).toBe(timezoneId);

    await context.close();
  });
}
