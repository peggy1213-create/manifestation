import { expect, test, type Page } from '@playwright/test';

/**
 * A 顯化 lives in the reader's own browser and there is no way to write one
 * down yet, so these tests put one there themselves — the same shape the store
 * writes (src/storage/local.ts).
 */
const WISH = '每週跑三次';

const snapshot = {
  manifestations: [
    {
      id: 'w1',
      userId: 'local',
      woop: {
        wish: WISH,
        outcome: '睡得比較好，早上有精神',
        obstacle: '下班太累，一坐下就不想動',
        plan: { cue: '下班回到家', action: '換上跑鞋' },
      },
      board: {
        tiles: [
          { id: 't1', kind: 'why', text: '想陪小孩一起跑' },
          { id: 't2', kind: 'process', text: '把跑鞋放在門口' },
          { id: 't3', kind: 'process', text: '先走十分鐘再跑' },
        ],
      },
      startDate: '2026-12-01',
      createdAt: '2026-12-01T00:00:00.000Z',
    },
  ],
  checkins: [],
  marbles: [],
};

async function seed(page: Page, data: unknown = snapshot) {
  await page.addInitScript((value) => {
    window.localStorage.setItem('clearpath/v1', JSON.stringify(value));
  }, data);
}

function jar(page: Page) {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('clearpath/v1');
    const parsed = raw ? (JSON.parse(raw) as { marbles?: unknown[] }) : {};
    return parsed.marbles ?? [];
  });
}

/** Clicks through the five steps without waiting out the three minutes. */
async function walkThrough(page: Page, next = '下一步') {
  for (let step = 0; step < 5; step += 1) {
    await page.getByRole('button', { name: next, exact: true }).click();
  }
}

test('the rehearsal runs its five steps in order', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await seed(page);
  await page.goto('/zh-TW/app/w1/rehearse/');

  // The wish it is a rehearsal of, before anything starts.
  await expect(page.getByText(WISH)).toBeVisible();
  await page.getByRole('button', { name: '開始' }).click();

  // 安頓: the breathing ring, with the pace as a word rather than only movement.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('安頓');
  await expect(page.getByText(/吸氣|吐氣/)).toBeVisible();

  // 你的為什麼, in the person's own words.
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('你的為什麼');
  await expect(page.getByRole('heading', { name: '想陪小孩一起跑' })).toBeVisible();

  // 遇見障礙 — never the outcome on its own.
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('遇見障礙');
  await expect(page.getByText('下班太累，一坐下就不想動', { exact: true })).toBeVisible();

  // 演練過程, one process tile at a time, in the first person.
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('演練過程');
  await expect(page.getByText('我看見自己：', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: '把跑鞋放在門口' })).toBeVisible();
  await expect(page.getByText('第 1 個小行動，共 2 個')).toBeVisible();

  // 鎖定計畫 — the if-then line, built from their own cue and action.
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('鎖定計畫');
  await expect(page.getByText('如果下班回到家，就換上跑鞋。', { exact: true })).toBeVisible();

  // And the finish, with the marble.
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('三分鐘走完了');
  await expect(page.getByRole('img', { name: /罐子/ })).toBeVisible();

  expect(errors).toEqual([]);
});

test('back goes to the step before, from the top', async ({ page }) => {
  await seed(page);
  await page.goto('/zh-TW/app/w1/rehearse/');
  await page.getByRole('button', { name: '開始' }).click();
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('遇見障礙');

  await page.getByRole('button', { name: '上一步', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('你的為什麼');
});

test('a finished rehearsal adds exactly one amber marble a day', async ({ page }) => {
  await seed(page);
  await page.goto('/zh-TW/app/w1/rehearse/');
  await page.getByRole('button', { name: '開始' }).click();
  await walkThrough(page);

  await expect(page.getByText('一顆琥珀色彈珠放進罐子了。')).toBeVisible();
  expect(await jar(page)).toHaveLength(1);
  await expect(page.getByText('罐子裡有 1 顆彈珠')).toBeVisible();

  // Round two, the same day: the jar stays as it was, kindly.
  await page.getByRole('button', { name: '再走一次' }).click();
  await walkThrough(page);
  await expect(page.getByText('今天的琥珀色彈珠已經在罐子裡了。')).toBeVisible();
  expect(await jar(page)).toHaveLength(1);
  await expect(page.getByText('罐子裡有 1 顆彈珠')).toBeVisible();
});

test('one marble a day, counted in the reader own timezone', async ({ browser }) => {
  // 23:30 in Taipei is still the previous day in Berlin. The marble has to land
  // on the day it is where the reader is.
  const context = await browser.newContext({ timezoneId: 'Asia/Taipei' });
  const page = await context.newPage();
  await seed(page);
  await page.goto('/zh-TW/app/w1/rehearse/');
  await page.getByRole('button', { name: '開始' }).click();
  await walkThrough(page);

  const marbles = (await jar(page)) as Array<{ date: string }>;
  const here = await page.evaluate(() =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date()),
  );
  expect(marbles).toHaveLength(1);
  expect(marbles[0]?.date).toBe(here);
  await context.close();
});

test('Esc leaves the rehearsal', async ({ page }) => {
  await seed(page);
  await page.goto('/zh-TW/app/w1/rehearse/');
  await page.getByRole('button', { name: '開始' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('安頓');

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/zh-TW\/$/);
});

test('it runs by keyboard alone, and says where it is', async ({ page }) => {
  await seed(page);
  await page.goto('/zh-TW/app/w1/rehearse/');

  // Tab to the start button and press it, with no pointer anywhere.
  const start = page.getByRole('button', { name: '開始' });
  await start.focus();
  await expect(start).toBeFocused();
  await page.keyboard.press('Enter');

  // Focus lands on the step, so a screen reader hears the step it is on.
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeFocused();

  // What a screen reader is told, once per step, through one live region.
  const status = page.locator('[role="status"][aria-live="polite"]');
  await expect(status).toContainText('安頓');

  await page.getByRole('button', { name: '下一步', exact: true }).press('Enter');
  await expect(status).toContainText('你的為什麼');
  await expect(status).toContainText('想陪小孩一起跑');

  // The countdown is not in the live region: it would be read out every second.
  await expect(status).not.toContainText('秒');

  // And the progress of the whole three minutes is exposed, not just drawn.
  const bar = page.getByRole('progressbar', { name: '演練進度' });
  await expect(bar).toHaveAttribute('aria-valuemax', '180');
});

test('pause stops the clock', async ({ page }) => {
  await seed(page);
  await page.goto('/zh-TW/app/w1/rehearse/');
  await page.getByRole('button', { name: '開始' }).click();

  await page.getByRole('button', { name: '暫停' }).click();
  await expect(page.getByRole('button', { name: '繼續' })).toBeVisible();

  // 安頓 runs for twenty seconds; two and a half of them should have passed.
  const before = await page.getByText(/^\d+ 秒$/).textContent();
  await page.waitForTimeout(2500);
  expect(await page.getByText(/^\d+ 秒$/).textContent()).toBe(before);
});

test('the clock runs on its own, without anyone pressing next', async ({ page }) => {
  await seed(page);
  await page.goto('/zh-TW/app/w1/rehearse/');
  await page.getByRole('button', { name: '開始' }).click();

  const countdown = page.getByText(/^\d+ 秒$/);
  const seconds = async () => Number((await countdown.textContent())?.replace(/\D/g, ''));
  const first = await seconds();
  await page.waitForTimeout(2500);
  expect(await seconds()).toBeLessThan(first);
});

test('asked for less movement, the ring holds still', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await seed(page);
  await page.goto('/zh-TW/app/w1/rehearse/');
  await page.getByRole('button', { name: '開始' }).click();

  const ring = page.locator('.border-terracotta\\/50').first();
  const first = await ring.evaluate((node) => getComputedStyle(node).transform);
  await page.waitForTimeout(1200);
  expect(await ring.evaluate((node) => getComputedStyle(node).transform)).toBe(first);

  // The pace is still readable, as a word.
  await expect(page.getByText(/吸氣|吐氣/)).toBeVisible();
  await context.close();
});

test('the English tree rehearses in English', async ({ page }) => {
  await seed(page);
  await page.goto('/en/app/w1/rehearse/');
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settle');

  for (let step = 0; step < 4; step += 1) {
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Locking in the plan');
  await expect(page.getByText('If 下班回到家, I 換上跑鞋.', { exact: true })).toBeVisible();
});

test('a 顯化 that is not there says so, kindly', async ({ page }) => {
  await page.goto('/zh-TW/app/w2/rehearse/');
  await expect(page.getByText('這裡還沒有可以演練的顯化')).toBeVisible();
  await expect(page.getByRole('link', { name: '回到今天' })).toBeVisible();
});

test('today lists what is on the device, with the way into the rehearsal', async ({ page }) => {
  await seed(page);
  await page.goto('/zh-TW/');
  const link = page.getByRole('link', { name: '開始三分鐘演練' });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/zh-TW\/app\/w1\/rehearse\/$/);
});
