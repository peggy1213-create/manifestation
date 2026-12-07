import { describe, expect, it } from 'vitest';
import { jarLayout } from './jar-layout';
import { JAR_CAPACITY, type MarbleKind } from './jar';

function kinds(count: number, kind: MarbleKind = 'step'): MarbleKind[] {
  return Array.from({ length: count }, () => kind);
}

describe('jarLayout', () => {
  it('lays out nothing for an empty jar', () => {
    expect(jarLayout([])).toEqual([]);
  });

  it('gives one spot per marble', () => {
    expect(jarLayout(kinds(7))).toHaveLength(7);
  });

  it('keeps every marble inside the jar', () => {
    for (const spot of jarLayout(kinds(JAR_CAPACITY))) {
      expect(spot.x - spot.r).toBeGreaterThanOrEqual(0);
      expect(spot.x + spot.r).toBeLessThanOrEqual(1);
      expect(spot.y - spot.r).toBeGreaterThanOrEqual(0);
      expect(spot.y + spot.r).toBeLessThanOrEqual(1);
    }
  });

  it('fills from the bottom up', () => {
    const spots = jarLayout(kinds(8));
    const firstRow = spots.slice(0, 4).map((spot) => spot.y);
    const secondRow = spots.slice(4, 8).map((spot) => spot.y);
    expect(Math.min(...firstRow)).toBeGreaterThan(Math.max(...secondRow));
  });

  it('leaves out marbles that would stack out of the jar', () => {
    expect(jarLayout(kinds(JAR_CAPACITY + 5))).toHaveLength(JAR_CAPACITY);
  });

  it('keeps each marble kind with its spot', () => {
    const spots = jarLayout(['step', 'rehearsal', 'adjust']);
    expect(spots.map((spot) => spot.kind)).toEqual(['step', 'rehearsal', 'adjust']);
  });

  it('draws the same jar every time', () => {
    // The share picture and the jar on screen are drawn by two different
    // renderers from this one function; they can only agree if it is stable.
    expect(jarLayout(kinds(9))).toEqual(jarLayout(kinds(9)));
  });

  it('does not stack marbles exactly on top of one another', () => {
    const spots = jarLayout(kinds(JAR_CAPACITY));
    const seen = new Set(spots.map((spot) => `${spot.x.toFixed(4)},${spot.y.toFixed(4)}`));
    expect(seen.size).toBe(spots.length);
  });
});
