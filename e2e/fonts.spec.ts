import { expect, test } from '@playwright/test';

/**
 * The app's own copy comes from the subset cut for it, and that is the only
 * font file we ship. Characters outside it — what a reader writes in their own
 * 願望 or 足跡 — come from the system faces at the end of the stack, which is
 * why no second request should ever appear.
 */
const SUBSET = 'noto-sans-tc-ui.woff2';

for (const path of ['/zh-TW/', '/zh-TW/board/', '/zh-TW/styleguide/', '/en/']) {
  test(`${path} draws its copy from the subset`, async ({ page }) => {
    const fonts: string[] = [];
    page.on('response', (response) => {
      const file = new URL(response.url()).pathname.split('/').pop() ?? '';
      if (file.endsWith('.woff2')) fonts.push(file);
    });

    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    expect(fonts).toContain(SUBSET);
    expect(await page.evaluate(() => document.fonts.check('700 30px "Noto Sans TC UI"'))).toBe(
      true,
    );

    // One Chinese file per page, plus Inter. Nothing is fetched per character.
    const chinese = fonts.filter((file) => file.startsWith('noto-sans-tc'));
    expect(chinese).toEqual([SUBSET]);
  });
}

test('a character we do not ship costs no download and still has a face to fall back to', async ({
  page,
}) => {
  await page.goto('/zh-TW/');
  await page.evaluate(() => document.fonts.ready);

  const later: string[] = [];
  page.on('response', (response) => {
    if (new URL(response.url()).pathname.endsWith('.woff2')) later.push(response.url());
  });

  // Characters no part of the product ships, as in someone's own 願望.
  const rendered = await page.evaluate(async () => {
    const written = document.createElement('p');
    written.textContent = '騏驥躑躅於蘺藩';
    document.body.append(written);
    await document.fonts.ready;
    return written.getBoundingClientRect().width;
  });

  expect(later).toEqual([]);
  // Laid out with real advances rather than collapsing to nothing; which face
  // draws them is the reader's system, not ours.
  expect(rendered).toBeGreaterThan(0);

  // And the stack names the system faces that cover them.
  const stack = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  for (const family of ['PingFang TC', 'Noto Sans CJK TC', 'Microsoft JhengHei']) {
    expect(stack).toContain(family);
  }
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
  const chinese = await page.evaluate(() =>
    getComputedStyle(document.body).fontFamily.split(',')[0]?.trim().replace(/^"|"$/g, ''),
  );
  expect(chinese).toBe('Noto Sans TC Punctuation');

  await page.goto('/en/');
  const english = await page.evaluate(() =>
    getComputedStyle(document.body).fontFamily.split(',')[0]?.trim().replace(/^"|"$/g, ''),
  );
  expect(english).toBe('Inter');
});
