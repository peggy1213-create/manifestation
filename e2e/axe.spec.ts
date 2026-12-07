import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * An axe pass on every page, in both locales and both colour schemes.
 *
 * Dark mode is included because half the design's contrast risk lives there:
 * a colour that inverts cannot carry fixed text on it, and that is exactly the
 * kind of mistake nobody sees in light mode (CLAUDE.md, "Conventions").
 *
 * Pages are checked empty and, for the pages that have one, with a practice
 * already written down — an empty state and a filled one are different pages
 * as far as accessibility is concerned.
 */
const paths = ['', 'today/', 'board/', 'jars/', 'new/', 'privacy/', 'settings/', 'styleguide/'];

async function check(page: Page) {
  // axe reads computed colours, so it has to run on a settled page. Under
  // `next dev` a route is compiled on first visit, and analysing mid-paint
  // reports contrast failures against a background that has not arrived yet.
  await page.waitForLoadState('load');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('main')).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  // Named, so a failure says which rule on which element rather than a count.
  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.map((node) => node.target.join(' ')),
    })),
  ).toEqual([]);
}

/** Writes a practice straight into storage, so these tests do not re-run the
 * whole form eight times over. */
async function seed(page: Page, locale: string) {
  await page.goto(`/${locale}/`);
  await page.evaluate(() => {
    const today = new Date().toISOString().slice(0, 10);
    window.localStorage.setItem(
      'clearpath/v1',
      JSON.stringify({
        manifestations: [
          {
            id: 'seed',
            userId: 'local',
            woop: {
              wish: '每天早上專心寫作三十分鐘',
              outcome: '寫完的那天早上，茶還是熱的',
              obstacle: '一坐下就想先看訊息',
              plan: { cue: '早上七點坐到桌前', action: '先寫十分鐘' },
            },
            startDate: today,
            createdAt: `${today}T00:00:00.000Z`,
          },
        ],
        checkins: [
          {
            id: `seed:${today}:step`,
            userId: 'local',
            manifestationId: 'seed',
            date: today,
            kind: 'step',
            note: '今天只寫了十分鐘',
          },
        ],
        settings: { soundOn: false },
      }),
    );
  });
}

for (const locale of ['zh-TW', 'en']) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`axe finds nothing on the empty pages (${locale}, ${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const path of paths) {
        await page.goto(`/${locale}/${path}`);
        await check(page);
      }
    });
  }

  test(`axe finds nothing once a practice is written down (${locale})`, async ({ page }) => {
    await seed(page, locale);
    for (const path of ['', 'today/', 'board/', 'jars/']) {
      await page.goto(`/${locale}/${path}`);
      await check(page);
    }
  });
}

test('axe finds nothing on the helpline card', async ({ page }) => {
  // Its own card colours, so it gets its own pass: an accent link on paper-2
  // is the one contrast mistake this design keeps offering.
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/zh-TW/new/');
    await page.getByLabel('會擋住我的是').fill('最近一直想死');
    await expect(page.getByRole('link', { name: /安心專線 1925/ })).toBeVisible();
    await check(page);
  }
});

test('axe finds nothing in the record sheet or the rehearsal', async ({ page }) => {
  await seed(page, 'zh-TW');
  await page.goto('/zh-TW/today/');

  await page.getByRole('button', { name: '改一下今天' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await check(page);
  await page.getByRole('button', { name: '先不要' }).click();

  await page.getByRole('button', { name: '開始三分鐘排練' }).click();
  await expect(page.getByRole('progressbar')).toBeVisible();
  await check(page);
});
