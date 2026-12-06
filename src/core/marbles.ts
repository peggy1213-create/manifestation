/**
 * The marble jar (彈珠罐).
 *
 * One marble is one kept promise to yourself. Marbles only ever go in: nothing
 * is taken out, nothing is reset, and a day without one is simply a day without
 * one (CLAUDE.md, "Kind tracking"). When a jar reaches 30 it gets a label and a
 * lid and moves to the shelf, and a new empty jar starts.
 *
 * This module is pure: geometry in viewBox units, counting, and the rules for
 * when a jar is full. Nothing here knows about React or storage.
 */
import type { IsoDate } from './date';

/** Marbles in a jar before it is sealed and shelved. */
export const JAR_CAPACITY = 30;

/**
 * What a marble was put in for.
 *
 * - `promise` — 小行動 done, the one you made to yourself. Terracotta.
 * - `practice` — a practice card read through. Honey.
 * - `rehearsal` — a 3-minute guided rehearsal. Clear amber.
 */
export type MarbleKind = 'promise' | 'practice' | 'rehearsal';

/**
 * How solid each marble is drawn.
 *
 * Rehearsal is "clear amber": the glass behind it shows through, which is what
 * tells it apart from honey at a glance. The number lives here rather than in
 * the component because src/design/tokens.test.ts has to blend it before it
 * can check the contrast anyone actually sees.
 */
export const marbleOpacity: Record<MarbleKind, number> = {
  promise: 1,
  practice: 1,
  rehearsal: 0.7,
};

/** Fixed order: the counts line, the legend and the colour tokens all follow it. */
export const marbleKinds: readonly MarbleKind[] = ['promise', 'practice', 'rehearsal'];

export function isMarbleKind(value: string): value is MarbleKind {
  return (marbleKinds as readonly string[]).includes(value);
}

/** What goes in a jar. `note` may be empty; a marble never needs words. */
export interface MarbleLike {
  id: string;
  kind: MarbleKind;
  date: IsoDate;
  note: string;
}

export interface MarbleCounts {
  total: number;
  promise: number;
  practice: number;
  rehearsal: number;
}

export function countMarbles(marbles: readonly MarbleLike[]): MarbleCounts {
  const counts: MarbleCounts = { total: 0, promise: 0, practice: 0, rehearsal: 0 };
  for (const marble of marbles) {
    counts.total += 1;
    counts[marble.kind] += 1;
  }
  return counts;
}

/** True once the jar has no room left, which is when it asks for its label. */
export function isJarFull(count: number): boolean {
  return count >= JAR_CAPACITY;
}

/** Room left in the open jar. Never negative, and never shown as a countdown. */
export function roomLeft(count: number): number {
  return Math.max(0, JAR_CAPACITY - count);
}

/**
 * Which jar new marbles go into: 1 while the first jar is open, 2 once that one
 * is on the shelf. Sealed jars are the only thing that moves it on, so a full
 * jar that has not been labelled yet keeps collecting nothing.
 */
export function openJarIndex(sealedJarCount: number): number {
  return sealedJarCount + 1;
}

/** Days with at least one marble — what the backup card counts, not a streak. */
export function daysWithMarbles(marbles: readonly MarbleLike[]): number {
  return new Set(marbles.map((marble) => marble.date)).size;
}

/* ---------------------------------------------------------------- geometry */

/**
 * The jar drawing, in viewBox units. The numbers are here rather than in the
 * component so the pile can be unit tested: every marble has to sit inside the
 * glass, and no two may overlap.
 *
 * A row holds 6, the row above it 5 nestled into the gaps, and so on — the way
 * spheres actually settle. 6 × 24 units fills the interior exactly, so the
 * centres are not jittered: any wobble at all would make neighbours touch.
 * Variety comes from each marble's swirl being turned a different way instead.
 */
export const jarGeometry = {
  width: 200,
  height: 212,
  /** Where glass gives way to marbles. */
  interior: { left: 26, right: 174, bottom: 196, top: 62 },
  radius: 12,
  rowSpacing: 21,
} as const;

export interface MarblePlacement {
  /** 0-based, counting from the bottom of the pile. */
  row: number;
  x: number;
  y: number;
  r: number;
}

/** 6 in a row, 5 in the row nestled above it. */
export function rowCapacity(row: number): number {
  const span = jarGeometry.interior.right - jarGeometry.interior.left;
  const full = Math.floor(span / (jarGeometry.radius * 2));
  return row % 2 === 0 ? full : full - 1;
}

/**
 * Where the nth marble sits. Bottom row first, left to right, so a jar looks
 * the same on every reload and a marble never moves once it has landed.
 */
export function placeMarble(index: number): MarblePlacement {
  const { interior, radius, rowSpacing } = jarGeometry;

  let row = 0;
  let remaining = index;
  while (remaining >= rowCapacity(row)) {
    remaining -= rowCapacity(row);
    row += 1;
  }

  const span = interior.right - interior.left;
  const full = rowCapacity(0);
  // Centres the row in the glass, then nestles odd rows into the gaps.
  const pad = (span - full * radius * 2) / 2;
  const firstX = interior.left + pad + radius + (row % 2 === 0 ? 0 : radius);

  return {
    row,
    x: firstX + remaining * radius * 2,
    y: interior.bottom - radius - row * rowSpacing,
    r: radius,
  };
}

export function placeMarbles(count: number): MarblePlacement[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => placeMarble(index));
}

/**
 * A small stable number from a marble's id, used to turn its swirl. Not random:
 * the same marble has to look the same tomorrow.
 */
export function swirlSeed(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) % 360;
  return hash;
}
