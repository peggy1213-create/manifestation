import { expect, test, type Page } from '@playwright/test';

/**
 * The whole loop, the way a tester will run it: write a 顯化, see the board
 * built from it, record today, watch a marble land in the jar, and share.
 *
 * It runs in zh-TW, which is the locale the first testers read, and once in
 * English to prove the second tree is a real tree and not a redirect.
 */
const zh = {
  wish: '每天早上專心寫作三十分鐘',
  outcome: '寫完的那天早上，茶還是熱的',
  obstacle: '一坐下就想先看訊息',
  cue: '早上七點坐到桌前',
  action: '把手機放到另一個房間，先寫十分鐘',
  note: '今天只寫了十分鐘，但坐下來了',
};

interface FieldLabels {
  wish: string;
  outcome: string;
  obstacle: string;
  cue: string;
  action: string;
  save: string;
}

async function writeWish(page: Page, locale: 'zh-TW' | 'en', labels: FieldLabels) {
  await page.goto(`/${locale}/new/`);
  await page.getByLabel(labels.wish).fill(zh.wish);
  await page.getByLabel(labels.outcome).fill(zh.outcome);
  await page.getByLabel(labels.obstacle).fill(zh.obstacle);
  await page.getByLabel(labels.cue).fill(zh.cue);
  await page.getByLabel(labels.action).fill(zh.action);
  await page.getByRole('button', { name: labels.save }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/today/$`));
}

test('the whole loop, in zh-TW', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  // 1. The home page says what this is before asking for anything.
  await page.goto('/zh-TW/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('顯化是一種練習');
  await expect(page.getByRole('heading', { name: '為什麼不是魔法' })).toBeVisible();
  await expect(page.getByText('Oettingen & Mayer (2002)')).toBeVisible();

  await page.getByRole('link', { name: '開始我的顯化' }).first().click();
  await expect(page).toHaveURL(/\/zh-TW\/new\/$/);

  // 2. The form will not store an outcome with no obstacle and no plan.
  await page.getByLabel('你的願望').fill(zh.wish);
  await page.getByRole('button', { name: '存下來，開始練習' }).click();
  await expect(page).toHaveURL(/\/zh-TW\/new\/$/);
  await expect(page.getByText('上面還有幾格空著，補完就可以存。')).toBeVisible();

  await writeWish(page, 'zh-TW', {
    wish: '你的願望',
    outcome: '最好的結果',
    obstacle: '會擋住我的是',
    cue: '如果（什麼時候、在哪裡）',
    action: '就（做這個小行動）',
    save: '存下來，開始練習',
  });

  // 3. 今天 shows the if-then line and the path.
  await expect(page.getByText(`如果${zh.cue}，就${zh.action}。`)).toBeVisible();
  await expect(page.getByText('第 1 / 66 天')).toBeVisible();

  // 4. Record today: two marbles and a note.
  await page.getByRole('button', { name: '記下今天' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: /做了那個小行動/ }).click();
  await sheet.getByRole('button', { name: /阻礙出現，我調整了/ }).click();
  await sheet.getByLabel('想寫幾個字嗎？').fill(zh.note);
  await sheet.getByRole('button', { name: '存下來' }).click();
  await expect(sheet).toBeHidden();

  await expect(page.getByText(/^今天記下了：/)).toBeVisible();
  await expect(page.getByText('2 / 22 顆彈珠')).toBeVisible();

  // 5. The board is built from what was written, steps first.
  await page.getByRole('navigation', { name: '主要導覽' }).getByRole('link', { name: '顯化板' }).click();
  await expect(page.getByText(zh.wish)).toBeVisible();
  await expect(page.getByRole('heading', { name: zh.cue })).toBeVisible();
  await expect(page.getByRole('heading', { name: zh.action })).toBeVisible();
  await expect(page.getByRole('heading', { name: zh.outcome })).toBeVisible();

  // 6. The shelf shows the jar, and the shared summary carries no writing.
  await page.getByRole('navigation', { name: '主要導覽' }).getByRole('link', { name: '罐子架' }).click();
  await expect(page.getByRole('img', { name: /現在的罐子/ })).toBeVisible();

  const summary = await page.locator('pre').innerText();
  expect(summary).toContain('第 1 週');
  expect(summary).not.toContain(zh.wish);
  expect(summary).not.toContain(zh.note);
  expect(summary).not.toMatch(/\d{4}-\d{2}-\d{2}/);

  // 7. The jar picture is drawn, and the 願望 is out of it until it is asked for.
  const preview = page.getByRole('img', { name: /要分享的圖片/ });
  await expect(preview).toBeVisible();
  const withoutWish = await preview.getAttribute('src');
  expect(withoutWish).toMatch(/^data:image\/png;base64,/);

  await page.getByLabel('把願望也放進圖裡').check();
  await expect
    .poll(async () => preview.getAttribute('src'), { timeout: 10_000 })
    .not.toBe(withoutWish);

  // 8. Reload: everything is still there, from this device alone.
  await page.reload();
  await expect(page.getByText('2 / 22 顆彈珠')).toBeVisible();

  expect(errors).toEqual([]);
});

test('the loop works in English too', async ({ page }) => {
  await writeWish(page, 'en', {
    wish: 'Your wish',
    outcome: 'The best outcome',
    obstacle: 'What stops me is',
    cue: 'If (when, or where)',
    action: 'then I will (this small step)',
    save: 'Save it and start',
  });

  await expect(page.getByText(`If ${zh.cue}, I will ${zh.action}.`)).toBeVisible();

  await page.getByRole('button', { name: 'Write down today' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: /I did the small step/ }).click();
  await sheet.getByRole('button', { name: 'Save it' }).click();
  await expect(page.getByText('1 of 22 marbles')).toBeVisible();
});

test('the rehearsal runs and drops its own marble', async ({ page }) => {
  await writeWish(page, 'zh-TW', {
    wish: '你的願望',
    outcome: '最好的結果',
    obstacle: '會擋住我的是',
    cue: '如果（什麼時候、在哪裡）',
    action: '就（做這個小行動）',
    save: '存下來，開始練習',
  });

  await page.getByRole('button', { name: '開始三分鐘排練' }).click();

  // The person's own words, not ours, and the outcome is one part of five.
  await expect(page.getByText(zh.wish)).toBeVisible();
  for (let part = 0; part < 5; part += 1) {
    await page.getByRole('button', { name: /下一段|結束/ }).click();
  }

  await expect(page.getByRole('heading', { name: '排練完成' })).toBeVisible();
  // The marble lands without being asked for twice.
  await expect(page.getByText('今天記下了：排練了過程')).toBeVisible();
});

test('a day can be corrected, and a marble taken back out', async ({ page }) => {
  await writeWish(page, 'zh-TW', {
    wish: '你的願望',
    outcome: '最好的結果',
    obstacle: '會擋住我的是',
    cue: '如果（什麼時候、在哪裡）',
    action: '就（做這個小行動）',
    save: '存下來，開始練習',
  });

  await page.getByRole('button', { name: '記下今天' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /做了那個小行動/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: '存下來' }).click();
  await expect(page.getByText('1 / 22 顆彈珠')).toBeVisible();

  // Reopening shows today as it stands, already ticked.
  await page.getByRole('button', { name: '改一下今天' }).click();
  const option = page.getByRole('dialog').getByRole('button', { name: /做了那個小行動/ });
  await expect(option).toHaveAttribute('aria-pressed', 'true');
  await option.click();
  await page.getByRole('dialog').getByRole('button', { name: '存下來' }).click();

  await expect(page.getByText('0 / 22 顆彈珠')).toBeVisible();
});

test('writing about self-harm shows the helpline for the reader locale', async ({ page }) => {
  // zh-TW gets the two Taiwanese lines; English, read worldwide, gets a
  // directory rather than one country's number.
  await page.goto('/zh-TW/new/');
  await page.getByLabel('會擋住我的是').fill('最近一直想死，什麼都做不下去');
  await expect(page.getByRole('link', { name: /安心專線 1925/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /生命線 1995/ })).toBeVisible();

  await page.getByRole('button', { name: '先收起來' }).click();
  await expect(page.getByRole('link', { name: /安心專線 1925/ })).toBeHidden();

  await page.goto('/en/new/');
  await page.getByLabel('What stops me is').fill('some days I want to die');
  await expect(page.getByRole('link', { name: 'Find A Helpline' })).toBeVisible();
  await expect(page.getByText('1925')).toBeHidden();
});

test('settings can export, and delete everything once the word is typed', async ({ page }) => {
  await writeWish(page, 'zh-TW', {
    wish: '你的願望',
    outcome: '最好的結果',
    obstacle: '會擋住我的是',
    cue: '如果（什麼時候、在哪裡）',
    action: '就（做這個小行動）',
    save: '存下來，開始練習',
  });

  await page.goto('/zh-TW/settings/');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '下載備份檔' }).click();
  expect((await download).suggestedFilename()).toMatch(/^clearpath-backup-\d{4}-\d{2}-\d{2}\.json$/);

  // The button stays asleep until the word matches exactly.
  const remove = page.getByRole('button', { name: '刪除全部' });
  await expect(remove).toBeDisabled();
  await page.getByLabel('請輸入「刪除」').fill('刪');
  await expect(remove).toBeDisabled();
  await page.getByLabel('請輸入「刪除」').fill('刪除');
  await expect(remove).toBeEnabled();
  await remove.click();

  await expect(page.getByText('都清掉了。這台裝置上已經沒有你的東西。')).toBeVisible();

  // And the browser really is empty afterwards.
  expect(await page.evaluate(() => window.localStorage.getItem('clearpath/v1'))).toBeNull();
  await page.goto('/zh-TW/today/');
  await expect(page.getByText('還沒有顯化')).toBeVisible();
});

test('a backup taken on one device restores onto an empty one', async ({ page }) => {
  await writeWish(page, 'zh-TW', {
    wish: '你的願望',
    outcome: '最好的結果',
    obstacle: '會擋住我的是',
    cue: '如果（什麼時候、在哪裡）',
    action: '就（做這個小行動）',
    save: '存下來，開始練習',
  });
  await page.getByRole('button', { name: '記下今天' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /做了那個小行動/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: '存下來' }).click();
  await expect(page.getByText('1 / 22 顆彈珠')).toBeVisible();

  await page.goto('/zh-TW/settings/');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '下載備份檔' }).click();
  const file = await (await download).path();

  // Wipe the device, the way a new phone would be.
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await page.goto('/zh-TW/today/');
  await expect(page.getByText('還沒有顯化')).toBeVisible();

  await page.goto('/zh-TW/settings/');
  await page.getByLabel('選擇備份檔').setInputFiles(file);
  await expect(page.getByText('還原好了，1 個顯化回來了。')).toBeVisible();

  await page.goto('/zh-TW/today/');
  await expect(page.getByText(zh.wish)).toBeHidden();
  await expect(page.getByText(`如果${zh.cue}，就${zh.action}。`)).toBeVisible();
  await expect(page.getByText('1 / 22 顆彈珠')).toBeVisible();
});

test('a file that is not ours is refused rather than half-read', async ({ page }) => {
  await page.goto('/zh-TW/settings/');
  await page.getByLabel('選擇備份檔').setInputFiles({
    name: 'diary.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"some":"other app"}'),
  });
  await expect(page.getByText('這個檔案不是 Clear Path 的備份檔。')).toBeVisible();
});
