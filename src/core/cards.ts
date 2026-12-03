import { daysBetween, type IsoDate } from './date';
import { createRandom, pickWeighted, type Random } from './rng';

/**
 * One card a day: a small prompt that moves the 顯化 forward. The deck leans
 * on what is missing rather than on luck — a 顯化 without an if-then line gets
 * 計畫 cards; a path that has gone quiet gets 放過今天 and 兩分鐘版本 instead
 * of a push.
 *
 * Card copy lives in messages/<locale>.json under `cards.<id>`, so both
 * locales are first-class and neither is a translation of the other.
 */
export type CardKind = 'plan' | 'twoMinute' | 'letItGo' | 'process' | 'obstacle' | 'picture';

export interface Card {
  id: string;
  kind: CardKind;
}

export const DECK: readonly Card[] = [
  { id: 'name-the-cue', kind: 'plan' },
  { id: 'write-if-then', kind: 'plan' },
  { id: 'pick-one-place', kind: 'plan' },
  { id: 'plan-for-tired', kind: 'plan' },
  { id: 'two-minute-version', kind: 'twoMinute' },
  { id: 'smallest-first-move', kind: 'twoMinute' },
  { id: 'set-a-timer', kind: 'twoMinute' },
  { id: 'let-today-pass', kind: 'letItGo' },
  { id: 'rest-counts', kind: 'letItGo' },
  { id: 'start-again-tomorrow', kind: 'letItGo' },
  { id: 'repeat-one-step', kind: 'process' },
  { id: 'same-time-tomorrow', kind: 'process' },
  { id: 'leave-it-ready', kind: 'process' },
  { id: 'name-the-obstacle', kind: 'obstacle' },
  { id: 'what-usually-stops-me', kind: 'obstacle' },
  { id: 'picture-the-step', kind: 'picture' },
  { id: 'read-your-own-words', kind: 'picture' },
];

export interface CardDraw {
  date: IsoDate;
  cardId: string;
  /** True for the one card a day that may be swapped. */
  redrawn: boolean;
}

export const REDRAWS_PER_DAY = 1;
/** A card drawn within this many days is held back, so the deck does not repeat itself. */
export const AVOID_RECENT_DAYS = 5;

export const BASE_WEIGHT = 1;
/** How much more likely a card the person actually needs becomes. */
export const NEED_WEIGHT = 4;

/** What the deck leans on. Both values come from the 顯化 and its marbles. */
export interface DrawNeed {
  /** Whether the 顯化 already has both halves of its if-then line. */
  hasIfThen: boolean;
  /** Days since the last step marble, or since the path started; null before it starts. */
  daysSinceStepMarble: number | null;
}

/** 3+ quiet days is when gentleness beats a prompt to do more. */
export const QUIET_DAYS = 3;

export function cardById(cardId: string): Card | null {
  return DECK.find((card) => card.id === cardId) ?? null;
}

/** The weight of each kind given what this 顯化 is missing. */
export function kindWeights(need: DrawNeed): Record<CardKind, number> {
  const quiet = need.daysSinceStepMarble !== null && need.daysSinceStepMarble >= QUIET_DAYS;
  return {
    plan: need.hasIfThen ? BASE_WEIGHT : NEED_WEIGHT,
    twoMinute: quiet ? NEED_WEIGHT : BASE_WEIGHT,
    letItGo: quiet ? NEED_WEIGHT : BASE_WEIGHT,
    process: BASE_WEIGHT,
    obstacle: BASE_WEIGHT,
    picture: BASE_WEIGHT,
  };
}

/** Today's card: the redraw if there was one, otherwise the first draw. */
export function cardOfToday(history: readonly CardDraw[], today: IsoDate): CardDraw | null {
  const todays = history.filter((draw) => draw.date === today);
  return todays.find((draw) => draw.redrawn) ?? todays[0] ?? null;
}

export function hasDrawnToday(history: readonly CardDraw[], today: IsoDate): boolean {
  return cardOfToday(history, today) !== null;
}

/** One redraw a day, and only once a card has been drawn. */
export function canRedraw(history: readonly CardDraw[], today: IsoDate): boolean {
  const todays = history.filter((draw) => draw.date === today);
  return todays.length > 0 && todays.filter((draw) => draw.redrawn).length < REDRAWS_PER_DAY;
}

/** Cards drawn within AVOID_RECENT_DAYS of `today`, today included. */
export function recentCardIds(history: readonly CardDraw[], today: IsoDate): string[] {
  return [
    ...new Set(
      history
        .filter((draw) => {
          const gap = daysBetween(draw.date, today);
          return gap >= 0 && gap <= AVOID_RECENT_DAYS;
        })
        .map((draw) => draw.cardId),
    ),
  ];
}

/**
 * The cards a draw may pick from: the deck minus anything recent, minus
 * anything the caller rules out. When that leaves nothing — a small deck and a
 * long quiet streak — the recency rule gives way rather than the person
 * getting no card at all.
 */
export function eligibleCards(
  history: readonly CardDraw[],
  today: IsoDate,
  exclude: readonly string[] = [],
): Card[] {
  const recent = new Set(recentCardIds(history, today));
  const ruledOut = new Set(exclude);
  const fresh = DECK.filter((card) => !recent.has(card.id) && !ruledOut.has(card.id));
  if (fresh.length > 0) return fresh;
  const relaxed = DECK.filter((card) => !ruledOut.has(card.id));
  return relaxed.length > 0 ? relaxed : [...DECK];
}

export interface DrawOptions {
  today: IsoDate;
  history: readonly CardDraw[];
  need: DrawNeed;
  /** A seeded generator. Tests pass one; the app lets the default stand. */
  random?: Random;
}

export type DrawResult =
  | { status: 'drawn'; draw: CardDraw }
  | { status: 'alreadyDrawn'; draw: CardDraw }
  | { status: 'noRedrawsLeft'; draw: CardDraw }
  | { status: 'nothingToRedraw' };

/**
 * Draws today's card, or hands back the one already drawn. The default seed is
 * the date itself, so a page reload cannot reroll the day's card even before
 * it reaches storage.
 */
export function drawToday(options: DrawOptions): DrawResult {
  const existing = cardOfToday(options.history, options.today);
  if (existing) return { status: 'alreadyDrawn', draw: existing };

  const card = pick(options, [], `draw-${options.today}`);
  return { status: 'drawn', draw: { date: options.today, cardId: card.id, redrawn: false } };
}

/** The one swap a day, never landing on the card it replaces. */
export function redrawToday(options: DrawOptions): DrawResult {
  const existing = cardOfToday(options.history, options.today);
  if (!existing) return { status: 'nothingToRedraw' };
  if (!canRedraw(options.history, options.today)) {
    return { status: 'noRedrawsLeft', draw: existing };
  }

  const card = pick(options, [existing.cardId], `redraw-${options.today}`);
  return { status: 'drawn', draw: { date: options.today, cardId: card.id, redrawn: true } };
}

function pick(options: DrawOptions, exclude: readonly string[], seed: string): Card {
  const candidates = eligibleCards(options.history, options.today, exclude);
  const weights = kindWeights(options.need);
  const random = options.random ?? createRandom(seed);
  const card = pickWeighted(candidates, (candidate) => weights[candidate.kind], random);
  // pickWeighted only returns null when every weight is zero, which the weight
  // table cannot produce; the fallback keeps the return type honest.
  return card ?? candidates[0] ?? DECK[0]!;
}
