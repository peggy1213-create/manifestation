import type { IsoDate } from './date';
import {
  jarStateFor,
  marblesByWeek,
  tallyByKind,
  weeksSinceStart,
  type JarState,
  type KindTally,
  type Marble,
  type MarbleKind,
  type WeekTally,
} from './jar';

/**
 * 分享我的進展 — an anonymous summary of the practice, as text.
 *
 * The summary is built from counts and nothing else. A 願望 and a 足跡 are the
 * two things a person writes in their own words, and neither can reach this
 * function: the input is marbles and dates. That is the whole privacy argument,
 * and share.test.ts holds it to it.
 *
 * It says what was done rather than what is planned, which is the point:
 * announcing a plan buys the feeling of having moved (Oettingen & Mayer, 2002),
 * while reporting what you actually did does not spend anything.
 */
export interface ShareSummary {
  /** Weeks since day 1, counting the week in progress. */
  weeks: number;
  jar: JarState;
  byKind: KindTally;
  perWeek: WeekTally[];
}

export function buildShareSummary(
  startDate: IsoDate,
  today: IsoDate,
  marbles: readonly Marble[],
): ShareSummary {
  return {
    weeks: weeksSinceStart(startDate, today),
    jar: jarStateFor(marbles.length),
    byKind: tallyByKind(marbles),
    perWeek: marblesByWeek(startDate, today, marbles),
  };
}

/**
 * The copy the summary is written in. Every one of these comes from
 * messages/<locale>.json, so neither locale is a translation of the other.
 *
 * `{…}` placeholders are filled in here rather than by next-intl, so that one
 * function owns the whole shape of the text and the test can read it.
 */
export interface ShareLabels {
  heading: string;
  /** Uses {weeks}. */
  weeksLine: string;
  /** Uses {filled} and {inJar}. */
  jarLine: string;
  /** Uses {week} and {counts}. */
  weekLine: string;
  /** Uses {label} and {count}, joined by ` · `. */
  kindCount: string;
  kinds: Record<MarbleKind, string>;
  footer: string;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in values ? String(values[key]) : whole,
  );
}

/** The summary as the text that lands on the clipboard. */
export function formatShareSummary(summary: ShareSummary, labels: ShareLabels): string {
  const counts = (tally: KindTally) =>
    (Object.keys(labels.kinds) as (keyof KindTally)[])
      .map((kind) => fill(labels.kindCount, { label: labels.kinds[kind], count: tally[kind] }))
      .join(' · ');

  return [
    labels.heading,
    fill(labels.weeksLine, { weeks: summary.weeks }),
    fill(labels.jarLine, { filled: summary.jar.filled, inJar: summary.jar.inCurrentJar }),
    '',
    ...summary.perWeek.map((week) =>
      fill(labels.weekLine, { week: week.week, counts: counts(week.counts) }),
    ),
    '',
    labels.footer,
  ].join('\n');
}
