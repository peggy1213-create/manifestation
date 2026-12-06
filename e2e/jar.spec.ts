import { expect, test, type Page } from '@playwright/test';

/**
 * The marble jar, as someone actually uses it: the ritual has to be done in
 * well under half a minute, the marbles have to still be there after a reload,
 * the jar has to seal at 30, and all of it has to work by keyboard with the
 * labels a screen reader reads out.
 */

const woop = {
  wish: '每天早上專心寫作三十分鐘',
  outcome: '寫完的那天早上，茶還是熱的。',
  obstacle: '一坐下就想先看訊息。',
  plan: { cue: '早上七點坐到桌前', action: '先寫十分鐘' },
};

/** Puts a 顯化 and `count` marbles straight into storage, as a past user. */
function snapshot(count: number): string {
  const kinds = ['promise', 'promise', 'practice', 'promise', 'rehearsal'];
  return JSON.stringify({
    manifestations: [
      {
        id: 'm1',
        userId: 'local',
        woop,
        steps: ['先寫十分鐘', '打開昨天的檔案'],
        startDate: '2026-11-01',
        createdAt: '2026-11-01T00:00:00.000Z',
      },
    ],
    marbles: Array.from({ length: count }, (_, i) => ({
      id: `mb_${i}`,
      userId: 'local',
      manifestationId: 'm1',
      jar: 1,
      kind: kinds[i % kinds.length],
      date: `2026-11-${String((i % 28) + 1).padStart(2, '0')}`,
      note: i === 0 ? '今天只寫了十分鐘，但坐下來了。' : '',
      steps: [],
      createdAt: `2026-11-01T08:00:${String(i).padStart(2, '0')}.000Z`,
    })),
    jars: [],
    preferences: [],
  });
}

async function openJar(page: Page, count: number) {
  await page.goto('/zh-TW/');
  await page.evaluate((data) => localStorage.setItem('clearpath/v1', data), snapshot(count));
  await page.goto('/zh-TW/app/m1/');
  // Wait for the browser to have read the jar back out of storage.
  await expect(page.getByText(/罐子裡有 \d+ 顆彈珠|罐子還是空的/).first()).toBeVisible();
}

const counts = (page: Page) => page.getByText(/罐子裡有 \d+ 顆彈珠/).first();
const marbles = (page: Page) =>
  page.getByRole('list', { name: /罐子裡有|罐子還是空的/ }).getByRole('button');

test('the wish and the if-then line are the first thing on the screen', async ({ page }) => {
  await openJar(page, 3);
  await expect(page.getByRole('heading', { level: 1, name: woop.wish })).toBeVisible();
  // 「就…」 carries the honey swipe; 「如果…」 does not.
  const marked = page.locator('.highlight-honey');
  await expect(marked).toHaveText('就先寫十分鐘。');
});

test('the whole ritual is three taps, and the marbles land in the jar', async ({ page }) => {
  await openJar(page, 0);
  await expect(page.getByText('罐子還是空的，等第一顆彈珠。')).toBeVisible();

  const started = Date.now();
  await page.getByRole('button', { name: '開始今天的練習' }).click();
  await expect(page.getByText(woop.obstacle)).toBeVisible();
  await page.getByRole('button', { name: '念完了' }).click();
  await page.getByRole('button', { name: '做到了', exact: true }).click();
  await page.getByRole('button', { name: '放進罐子' }).click();

  await expect(counts(page)).toContainText('罐子裡有 2 顆彈珠');
  await expect(counts(page)).toContainText('1 次做到');
  await expect(counts(page)).toContainText('1 張練習卡');
  // Three taps, with no waiting built into any of them.
  expect(Date.now() - started).toBeLessThan(10_000);
});

test('the shortcut skips to the promise and is two taps', async ({ page }) => {
  await openJar(page, 0);
  await page.getByRole('button', { name: '我已經做到今天的小行動' }).click();
  // Straight past the practice card.
  await expect(page.getByText('今天有做到對自己的小承諾嗎？')).toBeVisible();
  await expect(page.getByText(woop.obstacle)).toBeHidden();

  const started = Date.now();
  await page.getByRole('button', { name: '做到了', exact: true }).click();
  await page.getByRole('button', { name: '放進罐子' }).click();
  await expect(counts(page)).toContainText('罐子裡有 1 顆彈珠');
  // No practice card was read, so no honey marble was earned for it.
  await expect(counts(page)).toContainText('1 次做到');
  await expect(counts(page)).not.toContainText('練習卡');
  expect(Date.now() - started).toBeLessThan(5_000);
});

test('「還沒，晚點再說」 closes with nothing written down and nothing said', async ({ page }) => {
  await openJar(page, 4);
  await page.getByRole('button', { name: '開始今天的練習' }).click();
  await page.getByRole('button', { name: '還沒，晚點再說' }).click();

  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(counts(page)).toContainText('罐子裡有 4 顆彈珠');
  await page.reload();
  await expect(counts(page)).toContainText('罐子裡有 4 顆彈珠');
});

test('marbles survive a reload', async ({ page }) => {
  await openJar(page, 0);
  await page.getByRole('button', { name: '我已經做到今天的小行動' }).click();
  await page.getByRole('button', { name: '做到了', exact: true }).click();
  await page.getByLabel('今天的一句話').fill('今天只寫了十分鐘，但坐下來了。');
  await page.getByRole('button', { name: '放進罐子' }).click();
  await expect(counts(page)).toContainText('罐子裡有 1 顆彈珠');

  await page.reload();
  await expect(counts(page)).toContainText('罐子裡有 1 顆彈珠');
  await expect(marbles(page)).toHaveCount(1);
  await expect(marbles(page).first()).toHaveAccessibleName(/筆記：今天只寫了十分鐘/);
});

test('a marble is reachable by keyboard and says its date, kind and note', async ({ page }) => {
  await openJar(page, 3);
  const first = marbles(page).first();

  await expect(first).toHaveAccessibleName(/11月1日，做到小行動，筆記：今天只寫了十分鐘/);
  await expect(marbles(page).nth(2)).toHaveAccessibleName(/練習卡$/);

  await first.focus();
  await expect(first).toBeFocused();
  // Reading one puts its date, kind and note on the page for everyone else.
  await expect(page.getByText('今天只寫了十分鐘，但坐下來了。', { exact: true })).toBeVisible();
});

test('the jar itself has a label a screen reader can read', async ({ page }) => {
  await openJar(page, 5);
  await expect(page.getByRole('list', { name: /罐子裡有 5 顆彈珠/ })).toBeVisible();
});

test('dropping a marble is announced', async ({ page }) => {
  await openJar(page, 2);
  const live = page.locator('[aria-live="polite"]').first();
  await expect(live).toBeEmpty();

  await page.getByRole('button', { name: '我已經做到今天的小行動' }).click();
  await page.getByRole('button', { name: '做到了', exact: true }).click();
  await page.getByRole('button', { name: '放進罐子' }).click();

  await expect(live).toHaveText('放進 1 顆彈珠，罐子裡現在有 3 顆。');
});

test('at 30 the jar asks for a label, takes the lid and starts a new one', async ({ page }) => {
  await openJar(page, 29);

  await page.getByRole('button', { name: '我已經做到今天的小行動' }).click();
  await page.getByRole('button', { name: '做到了', exact: true }).click();
  await page.getByRole('button', { name: '放進罐子' }).click();

  await expect(counts(page)).toContainText('罐子裡有 30 顆彈珠');
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('罐子滿了')).toBeVisible();

  await page.getByLabel('給這個罐子一個名字').fill('重新開始寫作的那三十天');
  await page.getByRole('button', { name: '蓋上罐子，開一個新的' }).click();

  // A new empty jar, and the old one on the shelf with everything still in it.
  await expect(page.getByText('罐子還是空的，等第一顆彈珠。')).toBeVisible();
  await page.goto('/zh-TW/jars/');
  await expect(page.getByText('重新開始寫作的那三十天')).toBeVisible();
  await expect(page.getByText('裡面有 30 顆彈珠')).toBeVisible();
});

test('a full jar collects nothing until its lid is on', async ({ page }) => {
  await openJar(page, 30);
  await expect(page.getByRole('button', { name: '蓋上這個罐子' })).toBeVisible();
  await expect(page.getByRole('button', { name: '開始今天的練習' })).toBeHidden();
});

test('the backup card appears once, after a week of days with marbles', async ({ page }) => {
  await openJar(page, 6);
  await expect(page.getByText('要不要存一份備份檔？')).toBeHidden();

  await openJar(page, 7);
  await expect(page.getByText('要不要存一份備份檔？')).toBeVisible();
  await page.getByRole('button', { name: '知道了，先不用' }).click();
  await expect(page.getByText('要不要存一份備份檔？')).toBeHidden();

  await page.reload();
  await expect(page.getByText('要不要存一份備份檔？')).toBeHidden();
});

test('settings mentions a backup that has never been made, quietly', async ({ page }) => {
  await openJar(page, 7);
  await page.goto('/zh-TW/settings/');
  await expect(page.getByText('還沒有存過備份檔。')).toBeVisible();
  await expect(page.getByLabel('放進彈珠時發出聲音')).toBeChecked();
});

test('every marble is a touch target and the jar never scrolls sideways', async ({ page }) => {
  await openJar(page, 30);

  for (const index of [0, 15, 29]) {
    const box = await marbles(page).nth(index).boundingBox();
    expect(box, `marble ${index}`).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('drops the marbles in without animating them', async ({ page }) => {
    await openJar(page, 2);
    await page.getByRole('button', { name: '我已經做到今天的小行動' }).click();
    await page.getByRole('button', { name: '做到了', exact: true }).click();
    await page.getByRole('button', { name: '放進罐子' }).click();

    expect(
      await page.evaluate(
        () => document.getAnimations().filter((one) => one.playState === 'running').length,
      ),
    ).toBe(0);
    // The marble is in the jar all the same, and straight away.
    await expect(counts(page)).toContainText('罐子裡有 3 顆彈珠');
  });
});

/** Counts oscillators, which is the only part of the clink worth asserting. */
async function countClinks(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __clinks: number }).__clinks);
}

async function listenForClinks(page: Page) {
  await page.addInitScript(() => {
    const scope = window as unknown as { __clinks: number; AudioContext: typeof AudioContext };
    scope.__clinks = 0;
    const real = scope.AudioContext.prototype.createOscillator;
    scope.AudioContext.prototype.createOscillator = function patched(this: AudioContext) {
      scope.__clinks += 1;
      return real.call(this);
    };
  });
}

test('the clink can be turned off in settings', async ({ page }) => {
  await listenForClinks(page);
  await openJar(page, 2);

  const drop = async () => {
    await page.getByRole('button', { name: '我已經做到今天的小行動' }).click();
    await page.getByRole('button', { name: '做到了', exact: true }).click();
    await page.getByRole('button', { name: '放進罐子' }).click();
    await expect(page.locator('[aria-live="polite"]').first()).not.toBeEmpty();
  };

  await drop();
  expect(await countClinks(page)).toBeGreaterThan(0);

  await page.goto('/zh-TW/settings/');
  await page.getByLabel('放進彈珠時發出聲音').uncheck();
  await page.goto('/zh-TW/app/m1/');
  await expect(counts(page)).toBeVisible();

  const before = await countClinks(page);
  await drop();
  expect(await countClinks(page)).toBe(before);
});

test('nothing ever comes out of the jar', async ({ page }) => {
  await openJar(page, 5);
  // Reading a marble, then closing the ritual, leaves the count where it was.
  await marbles(page).nth(1).click();
  await page.getByRole('button', { name: '開始今天的練習' }).click();
  await page.keyboard.press('Escape');
  await expect(counts(page)).toContainText('罐子裡有 5 顆彈珠');
});
