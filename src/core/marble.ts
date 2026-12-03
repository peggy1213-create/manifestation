import { daysBetween, type IsoDate } from './date';

/**
 * A marble is one 足跡: proof a day was spent on the 顯化. Three kinds, one of
 * each per day at most, so a day can hold a step, a card and a rehearsal but
 * never two of the same thing.
 *
 * Marbles are never removed. A day that was lived cannot be un-lived, and a
 * jar that can empty itself would turn 足跡 into a score to defend.
 */
export type MarbleKind = 'step' | 'card' | 'rehearsal';

export const MARBLE_KINDS = ['step', 'card', 'rehearsal'] as const;

export interface Marble {
  id: string;
  date: IsoDate;
  kind: MarbleKind;
  /** What the person wrote, if anything. Never required. */
  note: string;
  /** Which 小行動 a step marble was for, by index into `steps`. */
  stepIndex: number | null;
  /** Which card a card marble came from. */
  cardId: string | null;
}

export interface MarbleInput {
  date: IsoDate;
  kind: MarbleKind;
  note?: string;
  stepIndex?: number | null;
  cardId?: string | null;
}

export function makeMarble(id: string, input: MarbleInput): Marble {
  return {
    id,
    date: input.date,
    kind: input.kind,
    note: (input.note ?? '').trim(),
    stepIndex: input.kind === 'step' ? (input.stepIndex ?? null) : null,
    cardId: input.kind === 'card' ? (input.cardId ?? null) : null,
  };
}

/** The one-per-kind-per-day rule, asked as a question. */
export function hasMarbleOn(marbles: readonly Marble[], date: IsoDate, kind: MarbleKind): boolean {
  return marbles.some((marble) => marble.date === date && marble.kind === kind);
}

export function marblesOn(marbles: readonly Marble[], date: IsoDate): Marble[] {
  return marbles.filter((marble) => marble.date === date);
}

export function marblesOfKind(marbles: readonly Marble[], kind: MarbleKind): Marble[] {
  return marbles.filter((marble) => marble.kind === kind);
}

/** The kinds still open today — what the UI can still offer. */
export function openKindsOn(marbles: readonly Marble[], date: IsoDate): MarbleKind[] {
  return MARBLE_KINDS.filter((kind) => !hasMarbleOn(marbles, date, kind));
}

/** The most recent date carrying a marble of this kind, or null. */
export function lastMarbleDate(marbles: readonly Marble[], kind: MarbleKind): IsoDate | null {
  return (
    marblesOfKind(marbles, kind)
      .map((marble) => marble.date)
      .sort()
      .at(-1) ?? null
  );
}

/**
 * Days since the last step marble, counting from `startDate` when there has
 * never been one — a path three days old with nothing in it needs the same
 * gentleness as one that has gone quiet for three days. Null before the path
 * starts.
 */
export function daysSinceStepMarble(
  marbles: readonly Marble[],
  startDate: IsoDate,
  today: IsoDate,
): number | null {
  const since = lastMarbleDate(marbles, 'step') ?? startDate;
  const days = daysBetween(since, today);
  return days < 0 ? null : days;
}

/** Every day with any marble on it, for the 66-day footprint grid. */
export function recordedDates(marbles: readonly Marble[]): IsoDate[] {
  return [...new Set(marbles.map((marble) => marble.date))].sort();
}
