import { describe, expect, it } from 'vitest';
import { JAR_CAPACITY } from './jar';
import { MARBLE_RADIUS, marblePosition, marblePositions } from './placement';

describe('marblePosition', () => {
  it('gives the same place for the same index, every time', () => {
    for (let index = 0; index < JAR_CAPACITY; index += 1) {
      expect(marblePosition(index)).toEqual(marblePosition(index));
    }
  });

  it('does not move when earlier or later marbles change', () => {
    const before = marblePositions(5);
    const after = marblePositions(JAR_CAPACITY);
    expect(after.slice(0, 5)).toEqual(before);
  });

  it('is a fixed table, not a reshuffle: the first marble never moves', () => {
    expect(marblePosition(0)).toMatchInlineSnapshot(`
      {
        "x": 0.06973372058322032,
        "y": 0.05458053655346853,
      }
    `);
  });

  it('stays inside the jar', () => {
    for (const { x, y } of marblePositions(JAR_CAPACITY)) {
      expect(x).toBeGreaterThanOrEqual(MARBLE_RADIUS / 2);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  });

  it('fills from the bottom up', () => {
    const positions = marblePositions(JAR_CAPACITY);
    expect(positions[0]!.y).toBeLessThan(positions[JAR_CAPACITY - 1]!.y);
  });

  it('packs rows of 6 and 5, offset like real marbles', () => {
    const positions = marblePositions(JAR_CAPACITY);
    const bottomRow = positions.slice(0, 6);
    const secondRow = positions.slice(6, 11);

    // One row of 6, then a row of 5 sitting in its gaps. Jitter moves a marble
    // a little, never into the row above.
    const spread = (row: typeof bottomRow) =>
      Math.max(...row.map((p) => p.y)) - Math.min(...row.map((p) => p.y));
    expect(spread(bottomRow)).toBeLessThan(0.05);
    expect(spread(secondRow)).toBeLessThan(0.05);
    expect(secondRow[0]!.y).toBeGreaterThan(bottomRow[0]!.y);
    expect(secondRow[0]!.x).toBeGreaterThan(bottomRow[0]!.x);
    expect(secondRow[0]!.x).toBeLessThan(bottomRow[1]!.x);
  });

  it('keeps marbles from sitting on top of each other', () => {
    const positions = marblePositions(JAR_CAPACITY);
    for (let a = 0; a < positions.length; a += 1) {
      for (let b = a + 1; b < positions.length; b += 1) {
        const dx = positions[a]!.x - positions[b]!.x;
        const dy = positions[a]!.y - positions[b]!.y;
        expect(Math.hypot(dx, dy)).toBeGreaterThan(MARBLE_RADIUS);
      }
    }
  });

  it('holds a full jar without running out of room', () => {
    expect(new Set(marblePositions(JAR_CAPACITY).map((p) => `${p.x},${p.y}`)).size).toBe(
      JAR_CAPACITY,
    );
  });

  it('wraps rather than returning nothing past the grid', () => {
    expect(marblePosition(40)).toEqual(marblePosition(40));
    expect(Number.isFinite(marblePosition(-1).x)).toBe(true);
  });
});

describe('marblePositions', () => {
  it('defaults to a whole jar and handles an empty one', () => {
    expect(marblePositions()).toHaveLength(JAR_CAPACITY);
    expect(marblePositions(0)).toEqual([]);
    expect(marblePositions(-3)).toEqual([]);
  });
});
