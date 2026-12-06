import type { IsoDate } from './date';

/**
 * A marble is one thing a person did, kept in the jar for that 顯化. An amber
 * one is a finished three-minute rehearsal.
 *
 * One rehearsal a day earns one marble, and rehearsing again the same day earns
 * nothing more — not as a rule against them, but because the jar should read as
 * days practised. That is why the id is derived from the day rather than random:
 * a second rehearsal writes the same record over the first one, so no count,
 * nowhere, can drift to two.
 */
export type MarbleKind = 'rehearsal';

export interface MarbleSeed {
  manifestationId: string;
  date: IsoDate;
  kind: MarbleKind;
}

export function marbleId({ manifestationId, date, kind }: MarbleSeed): string {
  return `${kind}:${manifestationId}:${date}`;
}

export interface MarbleLike extends MarbleSeed {
  id: string;
}

export function hasMarbleOn(
  marbles: readonly MarbleLike[],
  date: IsoDate,
  kind: MarbleKind = 'rehearsal',
): boolean {
  return marbles.some((marble) => marble.date === date && marble.kind === kind);
}

export function countMarbles(marbles: readonly MarbleLike[], kind?: MarbleKind): number {
  return kind ? marbles.filter((marble) => marble.kind === kind).length : marbles.length;
}
