import { createRandom } from './rng';
import { JAR_CAPACITY } from './jar';

/**
 * Where each marble sits in its jar, in a 0–1 box with y = 0 at the bottom.
 *
 * The position comes from the marble's index alone, so a jar looks the same
 * every time it is opened, on every device, forever. Hex packing (offset rows
 * of 6 and 5) is how marbles actually settle; a little seeded jitter keeps it
 * from looking like a spreadsheet.
 */
export interface MarblePosition {
  x: number;
  y: number;
}

/** Row widths from the bottom up: 6, 5, 6, 5, 6, 5 — room for 33, we use 30. */
const ROW_WIDTHS = [6, 5, 6, 5, 6, 5] as const;

const COLUMN_SPACING = 1 / 6;
/** Hex rows sit √3/2 of the spacing apart, not a full step. */
const ROW_HEIGHT = COLUMN_SPACING * (Math.sqrt(3) / 2);
const JITTER = 0.018;

/** Radius to draw a marble with, in the same 0–1 box. */
export const MARBLE_RADIUS = (COLUMN_SPACING / 2) * 0.9;

interface Cell {
  row: number;
  column: number;
  width: number;
}

const cells: readonly Cell[] = ROW_WIDTHS.flatMap((width, row) =>
  Array.from({ length: width }, (_, column) => ({ row, column, width })),
);

/**
 * The resting place of the marble at `index` (0-based). Indices past a jar's
 * capacity wrap, so a caller can never ask for a position and get nothing.
 */
export function marblePosition(index: number): MarblePosition {
  const cell = cells[((index % cells.length) + cells.length) % cells.length];
  if (!cell) return { x: 0.5, y: 0.5 };

  // 6-wide rows sit at the column centres; 5-wide rows sit in the gaps.
  const inset = cell.width === 6 ? COLUMN_SPACING / 2 : COLUMN_SPACING;
  const random = createRandom(`marble-${index}`);

  return {
    x: clamp(inset + cell.column * COLUMN_SPACING + jitter(random)),
    y: clamp(ROW_HEIGHT / 2 + cell.row * ROW_HEIGHT + jitter(random)),
  };
}

/** The first `count` positions, for drawing a whole jar. */
export function marblePositions(count: number = JAR_CAPACITY): MarblePosition[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => marblePosition(index));
}

function jitter(random: () => number): number {
  return (random() * 2 - 1) * JITTER;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}
