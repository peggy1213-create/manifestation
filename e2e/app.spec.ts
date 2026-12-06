import { expect, test, type Page } from '@playwright/test';

/**
 * 我的顯化: writing one down, changing it, and 放下.
 *
 * Nothing here leaves the browser, so "it survived" means it survived a
 * reload — that is the only durability this build has, and the test has to
 * check it rather than take it on trust.
 */

const wish = '每天早上專心寫作三十分鐘';

async function dismissExplainer(page: Page) {
  await expect(page.getByText('這些字只留在這台裝置上')).toBeVisible();
  await page.getByRole('button', { name: '知道了' }).click();
}

/** Walks the six questions, leaving the 顯化 written down and on the list. */
async function writeOne(page: Page) {
  await page.goto('/zh-TW/app/new/');

  await page.getByLabel('願望').fill(wish);
  await expect(page.getByText('每一步都自己存好了')).toBeVisible();
  await page.getByRole('button', { name: '下一步' }).click();

  await page.getByLabel('最好的結果').fill('寫完的那天早上，茶還是熱的');
  await page.getByRole('button', { name: '下一步' }).click();

  await page.getByLabel('內在阻礙').fill('一坐下就想先看訊息');
  await page.getByRole('button', { name: '下一步' }).click();

  await page.getByLabel('如果…', { exact: true }).fill('早上七點坐到桌前');
  await page.getByLabel('就…', { exact: true }).fill('先寫十分鐘');
  // The sentence reads back as one line, as it will on the board.
  await expect(page.getByText('如果早上七點坐到桌前，就先寫十分鐘。')).toBeVisible();
  await page.getByRole('button', { name: '下一步' }).click();

  await page.getByLabel('過程步驟').fill('打開昨天的檔案\n寫十分鐘');
  const first = page.getByRole('heading', { name: '1. 打開昨天的檔案' }).locator('..');
  await first.getByLabel('什麼時候').fill('早上七點');
  await first.getByLabel('在哪裡').fill('書桌前');
  await expect(page.getByRole('heading', { name: '2. 寫十分鐘' })).toBeVisible();
  await page.getByRole('button', { name: '下一步' }).click();

  await page.getByLabel('可能性 1–10').fill('8');
  await page.getByRole('button', { name: '完成' }).click();

  await expect(page).toHaveURL(/\/zh-TW\/app\/$/);
}

test('the first visit explains where the writing lives, once', async ({ page }) => {
  await page.goto('/zh-TW/app/');

  const explainer = page.getByText('這些字只留在這台裝置上');
  await expect(explainer).toBeVisible();

  // And it offers somewhere to go about it.
  await page.getByRole('link', { name: '看看怎麼存備份' }).click();
  await expect(page).toHaveURL(/\/zh-TW\/app\/backup\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('備份');

  await page.goto('/zh-TW/app/');
  await dismissExplainer(page);
  await page.reload();
  await expect(page.getByText('還沒有顯化')).toBeVisible();
  await expect(explainer).toBeHidden();
});

test('a 顯化 can be written down, and is still there after a reload', async ({ page }) => {
  await page.goto('/zh-TW/app/');
  await dismissExplainer(page);

  await writeOne(page);

  const row = page.getByRole('article').filter({ hasText: wish });
  await expect(row).toBeVisible();
  await expect(row.getByText('正在走')).toBeVisible();
  await expect(row.getByText('2 個小行動')).toBeVisible();
  await expect(row.getByRole('img', { name: '罐子裡有 0 個足跡' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('article').filter({ hasText: wish })).toBeVisible();
});

test('every answer is kept the moment it is typed, without pressing save', async ({ page }) => {
  await page.goto('/zh-TW/app/new/');
  await page.getByLabel('願望').fill('每週走路三次');
  await expect(page.getByText('每一步都自己存好了')).toBeVisible();

  // The URL now names the draft, so a reload comes back to it rather than
  // starting a new blank one.
  await expect(page).toHaveURL(/\?id=/);
  await page.reload();
  await expect(page.getByLabel('願望')).toHaveValue('每週走路三次');

  // And a half-written 顯化 is on the shelf as a draft, not hidden away.
  await page.goto('/zh-TW/app/');
  await expect(page.getByRole('article').filter({ hasText: '每週走路三次' })).toContainText(
    '還在寫',
  );
});

test('a written 顯化 can be changed, and the change survives a reload', async ({ page }) => {
  await page.goto('/zh-TW/app/');
  await dismissExplainer(page);
  await writeOne(page);

  await page
    .getByRole('article')
    .filter({ hasText: wish })
    .getByRole('link', { name: '改一下' })
    .click();
  await expect(page).toHaveURL(/\/zh-TW\/app\/edit\/\?id=/);

  await expect(page.getByLabel('願望')).toHaveValue(wish);
  await page.getByLabel('願望').fill('每天早上寫十分鐘');
  await expect(page.getByText('每一步都自己存好了')).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('願望')).toHaveValue('每天早上寫十分鐘');

  await page.goto('/zh-TW/app/');
  await expect(page.getByRole('article').filter({ hasText: '每天早上寫十分鐘' })).toBeVisible();
});

test('a low 可能性 offers a smaller wish, kindly, and takes you back to it', async ({ page }) => {
  await page.goto('/zh-TW/app/new/');
  await page.getByLabel('願望').fill('一年內寫完一本書');
  for (let question = 0; question < 5; question += 1) {
    await page.getByRole('button', { name: '下一步' }).click();
  }

  await expect(page.getByText('要不要把願望改小一點？')).toBeHidden();
  await page.getByLabel('可能性 1–10').fill('2');

  const offer = page.getByText('要不要把願望改小一點？');
  await expect(offer).toBeVisible();
  // An offer, not a gate: it can be waved off and nothing is withheld.
  await page.getByRole('button', { name: '不用，就這樣' }).click();
  await expect(offer).toBeHidden();

  await page.getByLabel('可能性 1–10').fill('1');
  await page.getByRole('button', { name: '回去把願望改小一點' }).click();
  await expect(page.getByLabel('願望')).toHaveValue('一年內寫完一本書');
});

test('放下 says what it means, and can be undone', async ({ page }) => {
  await page.goto('/zh-TW/app/');
  await dismissExplainer(page);
  await writeOne(page);

  await page
    .getByRole('article')
    .filter({ hasText: wish })
    .getByRole('button', { name: '放下' })
    .click();

  const sheet = page.getByRole('dialog');
  await expect(sheet).toContainText('放下不是你哪裡不好');
  await sheet.getByRole('button', { name: '放下它' }).click();

  const shelf = page.getByRole('region', { name: '放下的' });
  await expect(shelf.getByRole('article').filter({ hasText: wish })).toContainText('已經放下');

  await page.reload();
  await expect(page.getByRole('region', { name: '放下的' })).toContainText(wish);

  await page.getByRole('button', { name: '再拿回來' }).click();
  await expect(page.getByRole('region', { name: '放下的' })).toBeHidden();
  await expect(page.getByRole('article').filter({ hasText: wish })).toContainText('正在走');
});

test('the English tree writes one down too, in English', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/en/app/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('My wishes');
  await page.getByRole('button', { name: 'Got it' }).click();
  await page.getByRole('link', { name: 'Write a wish down' }).click();

  await page.getByLabel('Wish').fill('Write for thirty minutes each morning');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByLabel('The best outcome').fill('The tea is still hot');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByLabel('The obstacle inside you').fill('I check messages first');
  await page.getByRole('button', { name: 'Next', exact: true }).click();

  await page.getByLabel('If…', { exact: true }).fill('I sit at the desk at seven');
  await page.getByLabel('then…', { exact: true }).fill('I write for ten minutes');
  // Written out in English rather than translated from 如果…就….
  await expect(
    page.getByText('If I sit at the desk at seven, then I write for ten minutes.'),
  ).toBeVisible();
  await expect(page.getByText('Saved as you go')).toBeVisible();

  await page.goto('/en/app/');
  await expect(
    page.getByRole('article').filter({ hasText: 'Write for thirty minutes' }),
  ).toContainText('Walking it');

  expect(errors).toEqual([]);
});

test('the shelf and the builder fit the column without scrolling sideways', async ({ page }) => {
  await page.goto('/zh-TW/app/');
  await dismissExplainer(page);
  await writeOne(page);

  for (const path of ['/zh-TW/app/', '/zh-TW/app/new/', '/zh-TW/app/backup/']) {
    await page.goto(path);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth, path).toBeLessThanOrEqual(clientWidth);
  }
});
