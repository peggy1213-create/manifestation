import { expect, test, type Page } from '@playwright/test';

/** 顯化板 — build it, edit it, reload it. */
const boardPath = '/zh-TW/app/current/board/';

async function addStep(page: Page, text: string, when?: string) {
  await page.getByRole('button', { name: '加一個小行動' }).click();
  const sheet = page.getByRole('dialog', { name: '加一個小行動' });
  await sheet.getByLabel('寫在磚上的字').fill(text);
  if (when) await sheet.getByLabel('什麼時候、在哪裡').fill(when);
  await sheet.getByRole('button', { name: '放上去' }).click();
}

test('a board can be built, edited and reloaded', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto(boardPath);
  await expect(page.getByRole('heading', { level: 2, name: '過程' })).toBeVisible();

  await addStep(page, '打開昨天的檔案', '早上坐到桌前');
  await addStep(page, '寫十分鐘');
  await expect(page.getByRole('heading', { name: '打開昨天的檔案' })).toBeVisible();
  await expect(page.getByText('早上坐到桌前')).toBeVisible();

  // Order: the second step moves above the first and stays there.
  await page.getByRole('button', { name: '把「寫十分鐘」往上移' }).click();
  await expect(page.getByRole('heading', { level: 3 }).first()).toHaveText('寫十分鐘');

  // Editing one tile leaves the other alone.
  const first = page.locator('article').filter({ hasText: '打開昨天的檔案' });
  await first.getByRole('button', { name: '改一下' }).click();
  const editSheet = page.getByRole('dialog', { name: '改這一塊' });
  await editSheet.getByLabel('寫在磚上的字').fill('打開檔案，讀最後一段');
  await editSheet.getByRole('button', { name: '改好了' }).click();
  await expect(page.getByRole('heading', { name: '打開檔案，讀最後一段' })).toBeVisible();

  // 擋住我的 writes the obstacle and the if-then plan.
  await page.getByLabel('心裡會遇到的阻礙').fill('一坐下就想先看訊息');
  await page.getByLabel('如果', { exact: true }).fill('早上七點坐到桌前');
  await page.getByLabel('就', { exact: true }).fill('先寫十分鐘');
  await page.getByLabel('不在我掌控內的').fill('別人什麼時候回我訊息');
  await page.getByRole('heading', { level: 2, name: '足跡' }).click();
  await expect(page.getByText('如果早上七點坐到桌前，就先寫十分鐘。')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: '打開檔案，讀最後一段' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 3 }).first()).toHaveText('寫十分鐘');
  await expect(page.getByLabel('心裡會遇到的阻礙')).toHaveValue('一坐下就想先看訊息');
  await expect(page.getByLabel('不在我掌控內的')).toHaveValue('別人什麼時候回我訊息');

  // A tile is removed only after it asks.
  const removing = page.locator('article').filter({ hasText: '打開檔案，讀最後一段' });
  await removing.getByRole('button', { name: '刪掉' }).click();
  await removing.getByRole('button', { name: '留著' }).click();
  await expect(page.getByRole('heading', { name: '打開檔案，讀最後一段' })).toBeVisible();
  await removing.getByRole('button', { name: '刪掉' }).click();
  await removing.getByRole('button', { name: '確定刪掉' }).click();
  await expect(page.getByRole('heading', { name: '打開檔案，讀最後一段' })).toBeHidden();

  expect(errors).toEqual([]);
});

test('the plan already written offers itself as steps', async ({ page }) => {
  await page.goto(boardPath);
  await page.getByLabel('如果', { exact: true }).fill('早上七點坐到桌前');
  await page.getByLabel('就', { exact: true }).fill('先寫十分鐘，再存檔');
  await page.getByRole('heading', { level: 2, name: '足跡' }).click();

  await page.getByRole('button', { name: '＋ 先寫十分鐘' }).click();
  await expect(page.getByRole('heading', { name: '先寫十分鐘' })).toBeVisible();
  await expect(page.getByText('早上坐到桌前')).toBeHidden();
  // Taken suggestions leave the row; what is left is still on offer.
  await expect(page.getByRole('button', { name: '＋ 先寫十分鐘' })).toBeHidden();
  await expect(page.getByRole('button', { name: '＋ 再存檔' })).toBeVisible();
});

test('the example library adds a first step you can then edit', async ({ page }) => {
  await page.goto(boardPath);
  await page.getByRole('button', { name: '看看別人的第一步' }).click();

  const sheet = page.getByRole('dialog', { name: '別人的第一步' });
  await sheet.getByRole('button', { name: '睡眠' }).click();
  await sheet.getByRole('button', { name: /把手機放到房間外面充電/ }).click();

  const tile = page.locator('article').filter({ hasText: '把手機放到房間外面充電' });
  await expect(tile).toBeVisible();
  await tile.getByRole('button', { name: '改一下' }).click();
  await expect(
    page.getByRole('dialog', { name: '改這一塊' }).getByLabel('寫在磚上的字'),
  ).toHaveValue('把手機放到房間外面充電');
});

test('為什麼 holds three pictures and says so rather than refusing silently', async ({ page }) => {
  await page.goto(boardPath);

  for (const text of ['茶還是熱的', '桌上很乾淨', '肩膀是鬆的']) {
    await page.getByRole('button', { name: '加一張畫面' }).click();
    const sheet = page.getByRole('dialog', { name: '加一張畫面' });
    await sheet.getByLabel('寫在磚上的字').fill(text);
    await sheet.getByRole('button', { name: '放上去' }).click();
  }

  await expect(page.getByRole('button', { name: '加一張畫面' })).toBeHidden();
  await expect(page.getByText('3 張就夠了。想換一張的話，先刪掉一張。')).toBeVisible();
});

test('the board asks for nothing and counts nothing down', async ({ page }) => {
  await page.goto('/en/app/current/board/');
  await expect(page.getByRole('heading', { level: 2, name: 'Footprints' })).toBeVisible();
  await expect(page.getByText('No footprints here yet')).toBeVisible();

  // No dates and no countdowns on the board: no day numbers, no days left, no
  // deadline, no streak and no percentage. "Today" as a place to write is fine.
  const text = (await page.locator('main').innerText()).toLowerCase();
  for (const pattern of [/\bdays?\b/, /\bdeadline\b/, /\bstreak\b/, /\d+\s*%/, /\d{4}-\d{2}/]) {
    expect(text, `the board should not match ${pattern}`).not.toMatch(pattern);
  }
});

test('the board has room for its tiles and never scrolls sideways', async ({ page }) => {
  await page.goto(boardPath);
  await addStep(page, '打開昨天的檔案', '早上坐到桌前');

  const tile = page.locator('article').first();
  const box = await tile.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(140);

  for (const name of ['改一下', '刪掉']) {
    const control = tile.getByRole('button', { name });
    expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  }

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});
