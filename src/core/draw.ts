import type { IsoDate } from './date';

/**
 * 今天抽一張 — one card a day from the practice deck.
 *
 * The rules, in one place so the sheet cannot drift from them:
 *
 *   - One draw a day. Opening the sheet again shows the same card, so the day
 *     is not a slot machine.
 *   - One redraw, for when the card does not fit today. After that the day
 *     keeps the card it has.
 *   - Skipping is fine and records nothing: a day with no `doneCardId` is not
 *     a miss, it is just a day (CLAUDE.md, "Kind tracking").
 *   - A card marked 我做完了 is one honey marble, and ends the day's draw.
 *
 * The pick is deterministic from a seed, not random: the same person on the
 * same day gets the same card whether or not the write to storage landed, and
 * these tests can assert on real draws rather than on a mock.
 */

/** Only what the draw needs from a card; the full shape lives in src/content. */
export interface DrawableCard {
  id: string;
  group: string;
}

/** One day's draw. Absent means the day has not been drawn yet. */
export interface DayDraw {
  date: IsoDate;
  /** Cards shown today, in order: the draw, then the redraw if it was used. */
  shown: readonly string[];
  /** The card marked 我做完了, or null while the day is still open. */
  doneCardId: string | null;
}

export const DRAWS_PER_DAY = 1;
export const REDRAWS_PER_DAY = 1;

/** A card shown within this many days is passed over while others are free. */
export const AVOID_RECENT_DAYS = 14;

/** 32-bit FNV-1a. Small, stable, and enough to spread 18 cards over a year. */
function hash(seed: string): number {
  let value = 0x811c9dc5;
  for (let index = 0; index < seed.length; index += 1) {
    value ^= seed.charCodeAt(index);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

/**
 * The card for `seed` out of `candidates`, which must be in a stable order —
 * the deck's own order, as the content file lists it.
 */
function pick(candidates: readonly DrawableCard[], seed: string): DrawableCard | null {
  if (candidates.length === 0) return null;
  return candidates[hash(seed) % candidates.length] ?? null;
}

/**
 * Narrows the deck a step at a time, and keeps the last narrowing that still
 * leaves something to draw. A deck of 18 with a fortnight of history can run
 * out of fresh cards, and running out must not mean drawing nothing.
 */
function candidatesFor(
  deck: readonly DrawableCard[],
  exclude: readonly string[],
  avoidGroup: string | null,
): readonly DrawableCard[] {
  const notExcluded = deck.filter((card) => !exclude.includes(card.id));
  const pool = notExcluded.length > 0 ? notExcluded : deck;
  if (avoidGroup === null) return pool;
  const otherGroups = pool.filter((card) => card.group !== avoidGroup);
  return otherGroups.length > 0 ? otherGroups : pool;
}

/** The card the sheet is showing, or null before the first draw. */
export function currentCardId(draw: DayDraw | null): string | null {
  if (!draw || draw.shown.length === 0) return null;
  return draw.shown[draw.shown.length - 1] ?? null;
}

/** One redraw a day, and none once the card is done. */
export function canRedraw(draw: DayDraw | null): boolean {
  if (!draw || draw.shown.length === 0) return false;
  if (draw.doneCardId !== null) return false;
  return draw.shown.length < DRAWS_PER_DAY + REDRAWS_PER_DAY;
}

/** Card ids shown in the `AVOID_RECENT_DAYS` before `date`, most recent first. */
export function recentlyShown(
  history: readonly DayDraw[],
  date: IsoDate,
  withinDays: number = AVOID_RECENT_DAYS,
): string[] {
  return history
    .filter((day) => day.date < date)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, withinDays)
    .flatMap((day) => [...day.shown].reverse());
}

/**
 * The day's draw. Idempotent: given the day's existing draw it returns it
 * unchanged, so opening the sheet twice cannot spend the day's card.
 *
 * `seed` scopes the pick to one person and one day, e.g. `${userId}:${date}`.
 */
export function drawForDay(
  deck: readonly DrawableCard[],
  date: IsoDate,
  existing: DayDraw | null,
  history: readonly DayDraw[] = [],
  seed: string = date,
): DayDraw | null {
  if (existing && existing.date === date) return existing;

  const recent = recentlyShown(history, date);
  const lastGroup = deck.find((card) => card.id === recent[0])?.group ?? null;
  const card = pick(candidatesFor(deck, recent, lastGroup), seed);
  if (!card) return null;

  return { date, shown: [card.id], doneCardId: null };
}

/**
 * The one redraw. Returns the draw unchanged when there is no redraw left, so
 * a double tap cannot borrow tomorrow's.
 */
export function redrawForDay(
  deck: readonly DrawableCard[],
  draw: DayDraw,
  history: readonly DayDraw[] = [],
  seed: string = draw.date,
): DayDraw {
  if (!canRedraw(draw)) return draw;

  const exclude = [...draw.shown, ...recentlyShown(history, draw.date)];
  const shownGroup = deck.find((card) => card.id === currentCardId(draw))?.group ?? null;
  const card = pick(candidatesFor(deck, exclude, shownGroup), `${seed}#redraw`);
  // Only one card in the deck: there is nothing else to show.
  if (!card || card.id === currentCardId(draw)) return draw;

  return { ...draw, shown: [...draw.shown, card.id] };
}

/**
 * 我做完了 — drops the honey marble. Only the card on screen can be marked,
 * and only once, so one day never yields two marbles.
 */
export function markDone(draw: DayDraw, cardId: string): DayDraw {
  if (draw.doneCardId !== null) return draw;
  if (currentCardId(draw) !== cardId) return draw;
  return { ...draw, doneCardId: cardId };
}

/** Honey marbles in the jar: one for each day a card was marked done. */
export function marbleCount(history: readonly DayDraw[]): number {
  return history.filter((day) => day.doneCardId !== null).length;
}
