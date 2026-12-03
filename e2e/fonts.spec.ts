import { expect, test } from '@playwright/test';

/**
 * The app's own copy must come from the subset cut for it, and never from the
 * 4 MB of fallback slices: a zh-TW page used to pull eleven of those, around
 * 700 KB, just to draw its own labels.
 */
const UI_SUBSET = 'noto-sans-tc-ui.woff2';
const FALLBACK_SLICE = /noto-sans-tc-\d{3}\.woff2$/;

for (const path of ['/zh-TW/', '/zh-TW/board/', '/zh-TW/styleguide/', '/en/']) {
  test(`${path} draws its copy from the subset alone`, async ({ page }) => {
    const fonts: string[] = [];
    page.on('response', (response) => {
      const file = new URL(response.url()).pathname.split('/').pop() ?? '';
      if (file.endsWith('.woff2')) fonts.push(file);
    });

    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    expect(fonts).toContain(UI_SUBSET);
    expect(fonts.filter((file) => FALLBACK_SLICE.test(file))).toEqual([]);
    expect(await page.evaluate(() => document.fonts.check('700 30px "Noto Sans TC UI"'))).toBe(
      true,
    );
  });
}

test('a character someone writes themselves still gets a real glyph', async ({ page }) => {
  await page.goto('/zh-TW/');
  await page.evaluate(() => document.fonts.ready);

  const slices: string[] = [];
  page.on('response', (response) => {
    const file = new URL(response.url()).pathname.split('/').pop() ?? '';
    if (FALLBACK_SLICE.test(file)) slices.push(file);
  });

  // Characters no part of the product ships, as in someone's own 願望.
  await page.evaluate(() => {
    const written = document.createElement('p');
    written.textContent = '騏驥躑躅於蘺藩';
    document.body.append(written);
  });

  await expect.poll(() => slices.length, { timeout: 5000 }).toBeGreaterThan(0);
});

test('Latin and numbers are Inter, not the Chinese face', async ({ page }) => {
  await page.goto('/en/');
  const families = await page.evaluate(() =>
    getComputedStyle(document.body)
      .fontFamily.split(',')
      .map((name) => name.trim().replace(/^"|"$/g, '')),
  );
  expect(families[0]).toBe('Inter');
  expect(families.indexOf('Noto Sans TC UI')).toBeGreaterThan(0);
});

test('a Chinese page takes its ellipsis from the Chinese face', async ({ page }) => {
  // Inter also carries U+2026 and sits it on the baseline, which in
  // 「如果…就…」 reads as three full stops.
  await page.goto('/zh-TW/');
  const first = await page.evaluate(() =>
    getComputedStyle(document.body).fontFamily.split(',')[0]?.trim().replace(/^"|"$/g, ''),
  );
  expect(first).toBe('Noto Sans TC Punctuation');

  await page.goto('/en/');
  const english = await page.evaluate(() =>
    getComputedStyle(document.body).fontFamily.split(',')[0]?.trim().replace(/^"|"$/g, ''),
  );
  expect(english).toBe('Inter');
});
