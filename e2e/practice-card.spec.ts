import { expect, test, type Page } from '@playwright/test';
import cards from '../content/cards.zh-TW.json';

/**
 * 今天抽一張, in the browser: the sheet, the card turning over, the one
 * redraw, and the honey marble. The draw rules themselves are unit-tested in
 * src/core/draw.test.ts — these check that the sheet is wired to them, and
 * that nothing is recorded when the day is skipped.
 */

const titles = cards.cards.map((card) => card.title);

async function openSheet(page: Page) {
  await page.goto('/zh-TW/');
  await page.getByRole('button', { name: '今天的儀式' }).click();
  return page.getByRole('dialog');
}

/** The id of the card on screen, once it is there. */
async function shownCardId(page: Page): Promise<string> {
  const face = page.locator('[data-card-id]');
  await expect(face).toBeVisible();
  const id = await face.getAttribute('data-card-id');
  expect(titles.length).toBeGreaterThan(0);
  return id!;
}

test('opens the ritual sheet with the card face down', async ({ page }) => {
  const sheet = await openSheet(page);
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('button', { name: /今天抽一張/ })).toBeVisible();
  // Nothing is given away before it is turned over.
  for (const title of titles) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeHidden();
  }
});

test('turns the card over, showing what to do and why, with its source', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: /今天抽一張/ }).click();

  const id = await shownCardId(page);
  const card = cards.cards.find((entry) => entry.id === id)!;
  const group = cards.groups.find((entry) => entry.id === card.group)!;

  await expect(sheet.getByText(group.title, { exact: true })).toBeVisible();
  await expect(sheet.getByText(card.do, { exact: true })).toBeVisible();
  await expect(sheet.getByText('為什麼')).toBeVisible();
  await expect(sheet.getByText(card.why, { exact: false })).toBeVisible();
  await expect(sheet.getByRole('link', { name: card.source })).toHaveAttribute('href', card.link);
});

test('offers no action button, because none of those parts is built yet', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: /今天抽一張/ }).click();

  for (const name of ['改一下', '打開顯化板', '開始預演', '記下今天', '看罐子架']) {
    await expect(sheet.getByRole('link', { name: new RegExp(name) })).toHaveCount(0);
  }
});

test('gives the same card when the sheet is closed and opened again', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: /今天抽一張/ }).click();
  const first = await shownCardId(page);

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '今天的儀式' }).click();
  expect(await shownCardId(page)).toBe(first);
});

test('keeps the card across a reload: one draw a day', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: /今天抽一張/ }).click();
  const first = await shownCardId(page);

  await page.reload();
  await page.getByRole('button', { name: '今天的儀式' }).click();
  expect(await shownCardId(page)).toBe(first);
});

test('redraws once, then the day keeps the card it has', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: /今天抽一張/ }).click();
  const first = await shownCardId(page);

  await sheet.getByRole('button', { name: '換一張' }).click();
  await expect(page.locator(`[data-card-id="${first}"]`)).toHaveCount(0);
  const second = await shownCardId(page);
  expect(second).not.toBe(first);

  // One redraw: the button is gone rather than disabled, so nothing invites a
  // second tap.
  await expect(sheet.getByRole('button', { name: '換一張' })).toHaveCount(0);
});

test('drops a honey marble on 我做完了', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: /今天抽一張/ }).click();
  await sheet.getByRole('button', { name: '我做完了' }).click();

  const note = page.getByRole('status');
  await expect(note).toContainText('蜂蜜彈珠');

  // The marble is honey, and it is really drawn.
  const marble = note.locator('span[aria-hidden]').first();
  await expect(marble).toBeVisible();
  const colour = await marble.evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(colour).toBe('rgb(246, 200, 95)');

  // Done ends the day's draw: no second marble, and no redraw.
  await expect(sheet.getByRole('button', { name: '我做完了' })).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: '換一張' })).toHaveCount(0);
});

test('keeps the marble after a reload', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: /今天抽一張/ }).click();
  await sheet.getByRole('button', { name: '我做完了' }).click();

  await page.reload();
  await page.getByRole('button', { name: '今天的儀式' }).click();
  await expect(page.getByRole('status')).toContainText('蜂蜜彈珠');
});

test('records nothing when the day is skipped', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: /今天抽一張/ }).click();
  await page.keyboard.press('Escape');

  const stored = await page.evaluate(() => localStorage.getItem('clearpath/v1'));
  const snapshot = JSON.parse(stored ?? '{}');
  // The day keeps the card it showed, and that is all: no marble, and the
  // 66-day path is untouched.
  expect(snapshot.cardDraws).toHaveLength(1);
  expect(snapshot.cardDraws[0].doneCardId).toBeNull();
  expect(snapshot.checkins ?? []).toHaveLength(0);
});

test('never shows the zh-TW deck to an English reader', async ({ page }) => {
  await page.goto('/en/');
  await page.getByRole('button', { name: "Today's three minutes" }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toContainText('still being written');
  for (const title of titles) {
    await expect(sheet.getByText(title, { exact: true })).toHaveCount(0);
  }
});

test('turns the card over without movement when movement is not wanted', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: /今天抽一張/ }).click();

  await shownCardId(page);
  const face = page.locator('[data-card-id]');
  await expect(face).not.toHaveClass(/card-flip-in/);
  await expect(face).toBeVisible();
  await context.close();
});
