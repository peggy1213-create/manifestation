import { CYCLE_LENGTH_DAYS } from './cycle';
import { daysBetween, type IsoDate } from './date';

/**
 * 彈珠罐 — the jar, and the marbles that go in it.
 *
 * A marble is one thing you actually did today. It is not a score: there is
 * nothing to lose, no streak to break, and a day with no marble is simply a day
 * with no marble (CLAUDE.md, "Kind tracking").
 *
 * A jar holds 22 marbles, about three weeks of practice, so three full jars is
 * the whole 66-day path. 22 rather than 66 because a jar you can actually fill
 * is the point of the metaphor: Lally et al. (2010) put the median habit at 66
 * days, which is a long time to look at a jar that never fills.
 */
export const JAR_CAPACITY = 22;

/** 三個罐子 = 66 天. Kept as an assertion rather than a comment. */
export const JARS_PER_CYCLE = Math.ceil(CYCLE_LENGTH_DAYS / JAR_CAPACITY);

/**
 * What you did, not how well you did it. Three kinds, because the practice has
 * three repeatable moves and the evidence behind each is different:
 *
 * - `step`      你做了那個小行動 — the if-then plan fired (Gollwitzer & Sheeran).
 * - `rehearsal` 你排練了過程 — the process rehearsal (Pham & Taylor).
 * - `adjust`    阻礙出現了，你改了計畫 — mental contrasting, met head on.
 */
export const marbleKinds = ['step', 'rehearsal', 'adjust'] as const;

export type MarbleKind = (typeof marbleKinds)[number];

export function isMarbleKind(value: unknown): value is MarbleKind {
  return typeof value === 'string' && (marbleKinds as readonly string[]).includes(value);
}

/** One marble: the day it was dropped in, and which of the three moves it was. */
export interface Marble {
  date: IsoDate;
  kind: MarbleKind;
}

export type KindTally = Record<MarbleKind, number>;

export function emptyTally(): KindTally {
  return { step: 0, rehearsal: 0, adjust: 0 };
}

export function tallyByKind(marbles: readonly Marble[]): KindTally {
  return marbles.reduce<KindTally>((tally, marble) => {
    tally[marble.kind] += 1;
    return tally;
  }, emptyTally());
}

export interface JarState {
  /** Every marble dropped in, across all the jars. */
  total: number;
  /** Jars that reached 22 and went on the shelf. */
  filled: number;
  /** Marbles in the jar being filled now, 0–21. */
  inCurrentJar: number;
  capacity: number;
}

export function jarStateFor(total: number): JarState {
  const safe = Math.max(0, Math.floor(total));
  return {
    total: safe,
    filled: Math.floor(safe / JAR_CAPACITY),
    inCurrentJar: safe % JAR_CAPACITY,
    capacity: JAR_CAPACITY,
  };
}

/**
 * Which week of the practice `on` falls in, counting from 1. Week 1 is days
 * 1–7. Days before the start are week 1 too, so a clock skewed by an hour
 * cannot produce a week 0.
 */
export function weekOfPractice(startDate: IsoDate, on: IsoDate): number {
  return Math.max(1, Math.floor(daysBetween(startDate, on) / 7) + 1);
}

/** Weeks since the practice began, counting the week in progress. */
export function weeksSinceStart(startDate: IsoDate, today: IsoDate): number {
  return weekOfPractice(startDate, today);
}

export interface WeekTally {
  /** 1-based week of the practice. */
  week: number;
  counts: KindTally;
  total: number;
}

/**
 * Marbles by kind, week by week — the shape the shared summary reports.
 *
 * Every week from 1 to the week in progress is present, including the quiet
 * ones: a week with no marbles is part of the picture, and leaving it out would
 * redraw the practice as better than it was.
 */
export function marblesByWeek(
  startDate: IsoDate,
  today: IsoDate,
  marbles: readonly Marble[],
): WeekTally[] {
  const weeks = weeksSinceStart(startDate, today);

  return Array.from({ length: weeks }, (_, index): WeekTally => {
    const week = index + 1;
    const counts = tallyByKind(
      marbles.filter((marble) => weekOfPractice(startDate, marble.date) === week),
    );
    return { week, counts, total: counts.step + counts.rehearsal + counts.adjust };
  });
}

/** The distinct days with at least one marble, for the 66-day footprint grid. */
export function recordedDates(marbles: readonly Marble[]): IsoDate[] {
  return [...new Set(marbles.map((marble) => marble.date))].sort();
}
