import { expect, test } from '@playwright/test';

const pages = [
  { path: '/zh-TW/', lang: 'zh-TW', headline: '顯化是一種練習' },
  { path: '/en/', lang: 'en', headline: 'A practice, not a wish you send out' },
  { path: '/zh-TW/today/', lang: 'zh-TW', headline: '今天' },
  { path: '/en/today/', lang: 'en', headline: 'Today' },
];

for (const { path, lang, headline } of pages) {
  test(`${path} renders`, async ({ page }) => {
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

// On the home page a switcher that keeps your place and one that always goes
// back to the start look identical, which is how the second shipped.
for (const [path, English, Chinese] of [
  ['today/', '/en/today/', '/zh-TW/today/'],
  ['board/', '/en/board/', '/zh-TW/board/'],
  ['jars/', '/en/jars/', '/zh-TW/jars/'],
  ['new/', '/en/new/', '/zh-TW/new/'],
  ['privacy/', '/en/privacy/', '/zh-TW/privacy/'],
  ['settings/', '/en/settings/', '/zh-TW/settings/'],
  ['styleguide/', '/en/styleguide/', '/zh-TW/styleguide/'],
] as const) {
  test(`the switcher keeps your place on ${path}`, async ({ page }) => {
    await page.goto(`/zh-TW/${path}`);

    await page.getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(new RegExp(`${English}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.getByRole('link', { name: '繁體中文' }).click();
    await expect(page).toHaveURL(new RegExp(`${Chinese}$`));
  });
}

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
