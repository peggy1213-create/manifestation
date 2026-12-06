import { expect, test, type Page } from '@playwright/test';

const zh = {
  wish: '每週跑三次',
  outcome: '呼吸變順，早上起來有精神',
  obstacle: '下班後覺得太累，就不想換衣服',
  cue: '下班回到家',
  action: '先換上跑鞋，走出門五分鐘',
};

async function fillZh(page: Page, values = zh) {
  await page.getByLabel('願望').fill(values.wish);
  await page.getByLabel('最好的結果').fill(values.outcome);
  await page.getByLabel('心裡的阻礙').fill(values.obstacle);
  await page.getByLabel('如果…', { exact: true }).fill(values.cue);
  await page.getByLabel('就…', { exact: true }).fill(values.action);
}

function stored(page: Page) {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('clearpath/v1');
    return raw ? ((JSON.parse(raw) as { manifestations?: unknown[] }).manifestations ?? []) : [];
  });
}

test('a 顯化 written down goes straight into its rehearsal', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/zh-TW/');
  await page.getByRole('link', { name: '寫下第一個顯化' }).click();
  await expect(page).toHaveURL(/\/zh-TW\/app\/new\/$/);

  // Nothing is written yet, so the line is blank rather than the example from
  // the placeholders: the app does not put words in anyone's mouth.
  await expect(page.getByText('如果⋯⋯，就⋯⋯。')).toBeVisible();

  await fillZh(page);

  // And it is built as they type, before anything is saved.
  await expect(page.getByText('如果下班回到家，就先換上跑鞋，走出門五分鐘。')).toBeVisible();

  await page.getByRole('button', { name: '存下來，開始演練' }).click();
  await expect(page).toHaveURL(/\/zh-TW\/app\/w1\/rehearse\/$/);

  // It is the rehearsal of what was just written, in those words.
  await expect(page.getByText(zh.wish)).toBeVisible();
  await page.getByRole('button', { name: '開始' }).click();
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByRole('heading', { name: zh.outcome })).toBeVisible();
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByText(zh.obstacle, { exact: true })).toBeVisible();

  expect(await stored(page)).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('an empty form says what is left, and saves nothing', async ({ page }) => {
  await page.goto('/zh-TW/app/new/');
  await page.getByRole('button', { name: '存下來，開始演練' }).click();

  // One alert, taking focus, and every missing part marked at once.
  // Next's own route announcer is also a live region, so name the one on the form.
  const alert = page.getByRole('alert').filter({ hasText: '還有幾個地方要寫' });
  await expect(alert).toContainText('還有幾個地方要寫');
  await expect(alert).toBeFocused();
  await expect(page.getByText('這裡還是空的，寫一句就好')).toHaveCount(5);

  await expect(page).toHaveURL(/\/zh-TW\/app\/new\/$/);
  expect(await stored(page)).toHaveLength(0);
});

test('a wish without its obstacle and plan cannot be saved', async ({ page }) => {
  await page.goto('/zh-TW/app/new/');
  await page.getByLabel('願望').fill(zh.wish);
  await page.getByLabel('最好的結果').fill(zh.outcome);
  await page.getByRole('button', { name: '存下來，開始演練' }).click();

  await expect(page.getByRole('alert').filter({ hasText: '還有幾個地方要寫' })).toBeVisible();
  expect(await stored(page)).toHaveLength(0);
});

test('what is written down is on 今天 afterwards, with a way to write another', async ({
  page,
}) => {
  await page.goto('/zh-TW/app/new/');
  await fillZh(page);
  await page.getByRole('button', { name: '存下來，開始演練' }).click();
  await expect(page).toHaveURL(/\/app\/w1\/rehearse\/$/);

  await page.goto('/zh-TW/');
  await expect(page.getByText(zh.wish)).toBeVisible();
  await expect(page.getByRole('link', { name: '開始三分鐘演練' })).toBeVisible();

  // A second one takes the next free slot rather than overwriting the first.
  await page.getByRole('link', { name: '再寫一個顯化' }).click();
  await fillZh(page, { ...zh, wish: '每天讀二十分鐘' });
  await page.getByRole('button', { name: '存下來，開始演練' }).click();
  await expect(page).toHaveURL(/\/app\/w2\/rehearse\/$/);
  expect(await stored(page)).toHaveLength(2);
});

test('the English tree writes in English', async ({ page }) => {
  await page.goto('/en/');
  await page.getByRole('link', { name: 'Write your first wish' }).click();

  await page.getByLabel('Wish').fill('Run three times a week');
  await page.getByLabel('The best realistic outcome').fill('Breathing easier in the morning');
  await page.getByLabel('The obstacle inside you').fill('Too tired after work');
  await page.getByLabel('If…', { exact: true }).fill('I get home from work');
  await page.getByLabel('…then I', { exact: true }).fill('put my running shoes on');

  await expect(page.getByText('If I get home from work, I put my running shoes on.')).toBeVisible();
  await page.getByRole('button', { name: 'Save it and begin' }).click();
  await expect(page).toHaveURL(/\/en\/app\/w1\/rehearse\/$/);
  await expect(page.getByRole('button', { name: 'Begin' })).toBeVisible();
});
