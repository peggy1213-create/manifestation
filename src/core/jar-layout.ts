import { JAR_CAPACITY, type MarbleKind } from './jar';

/**
 * Where the marbles sit in the jar.
 *
 * Pure maths in a unit square — x from 0 (left) to 1 (right), y from 0 (the
 * top of the jar's inside) to 1 (resting on the bottom) — so the jar on screen
 * and the jar drawn on the 1080×1350 canvas for sharing place every marble
 * identically. A share picture that does not match what the person is looking
 * at is a bug nobody would ever report.
 *
 * The scatter is deterministic: a jar looks the same every time it is drawn,
 * which also keeps the Playwright screenshots honest.
 */
export interface MarbleSpot {
  x: number;
  y: number;
  /** Radius, as a fraction of the jar's inside width. */
  r: number;
  kind: MarbleKind;
}

const PER_ROW = 4;
const RADIUS = 0.1;

/** A small, stable offset from an index: enough to look poured, not stacked. */
function jitter(index: number, salt: number): number {
  const value = Math.sin((index + 1) * (12.9898 + salt)) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
}

/**
 * Spots for `marbles`, oldest first, filling from the bottom row up.
 *
 * Only the marbles of the jar being filled now are laid out — pass the
 * remainder, not the lifetime total. More than `capacity` marbles would stack
 * out of the jar, so the extra ones are left out.
 */
export function jarLayout(
  kinds: readonly MarbleKind[],
  capacity: number = JAR_CAPACITY,
): MarbleSpot[] {
  const rows = Math.max(1, Math.ceil(capacity / PER_ROW));
  const rowHeight = 1 / rows;

  return kinds.slice(0, capacity).map((kind, index) => {
    const row = Math.floor(index / PER_ROW);
    const column = index % PER_ROW;
    // Odd rows sit half a marble over, the way poured spheres actually nest.
    const stagger = row % 2 === 1 ? 0.5 / PER_ROW : 0;
    const x = (column + 0.5) / PER_ROW + stagger;

    return {
      // Bottom row first, with the marble resting on the floor of the jar.
      x: clamp(x + jitter(index, 0) * 0.02, RADIUS, 1 - RADIUS),
      y: clamp(1 - (row + 0.5) * rowHeight + jitter(index, 7) * rowHeight * 0.12, RADIUS, 1 - RADIUS),
      r: RADIUS,
      kind,
    };
  });
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
