import { describe, expect, it } from 'vitest';
import {
  JAR_CAPACITY,
  countMarbles,
  daysWithMarbles,
  isJarFull,
  isMarbleKind,
  jarGeometry,
  marbleKinds,
  openJarIndex,
  placeMarble,
  placeMarbles,
  roomLeft,
  rowCapacity,
  swirlSeed,
  type MarbleKind,
  type MarbleLike,
} from './marbles';

function marble(id: string, kind: MarbleKind, date = '2026-12-01'): MarbleLike {
  return { id, kind, date, note: '' };
}

describe('counting', () => {
  it('counts nothing as nothing', () => {
    expect(countMarbles([])).toEqual({ total: 0, promise: 0, practice: 0, rehearsal: 0 });
  });

  it('counts the jar in the counts line', () => {
    const jar: MarbleLike[] = [
      ...Array.from({ length: 12 }, (_, i) => marble(`p${i}`, 'promise')),
      ...Array.from({ length: 4 }, (_, i) => marble(`c${i}`, 'practice')),
      ...Array.from({ length: 2 }, (_, i) => marble(`r${i}`, 'rehearsal')),
    ];
    expect(countMarbles(jar)).toEqual({ total: 18, promise: 12, practice: 4, rehearsal: 2 });
  });

  it('counts days, not marbles, for the backup card', () => {
    expect(
      daysWithMarbles([
        marble('a', 'promise', '2026-12-01'),
        marble('b', 'practice', '2026-12-01'),
        marble('c', 'promise', '2026-12-02'),
      ]),
    ).toBe(2);
  });

  it('knows the three kinds and nothing else', () => {
    expect(marbleKinds).toEqual(['promise', 'practice', 'rehearsal']);
    expect(isMarbleKind('promise')).toBe(true);
    expect(isMarbleKind('streak')).toBe(false);
  });
});

describe('a full jar', () => {
  it('seals at 30 and not before', () => {
    expect(isJarFull(29)).toBe(false);
    expect(isJarFull(JAR_CAPACITY)).toBe(true);
  });

  it('never reports negative room', () => {
    expect(roomLeft(28)).toBe(2);
    expect(roomLeft(31)).toBe(0);
  });

  it('moves on to the next jar only once one is sealed', () => {
    expect(openJarIndex(0)).toBe(1);
    expect(openJarIndex(2)).toBe(3);
  });
});

describe('the pile', () => {
  const { interior, radius } = jarGeometry;

  it('nestles each row into the one below', () => {
    expect(rowCapacity(0)).toBe(6);
    expect(rowCapacity(1)).toBe(5);
    expect(rowCapacity(2)).toBe(6);
  });

  it('fills from the bottom, left to right', () => {
    const [first, second, seventh] = [placeMarble(0), placeMarble(1), placeMarble(6)];
    expect(first.row).toBe(0);
    expect(second.row).toBe(0);
    expect(second.x).toBeGreaterThan(first.x);
    // The seventh starts the row above, nestled half a marble across.
    expect(seventh.row).toBe(1);
    expect(seventh.y).toBeLessThan(first.y);
    expect(seventh.x).toBeCloseTo(first.x + radius, 5);
  });

  it('keeps a full jar inside the glass', () => {
    for (const marblePlacement of placeMarbles(JAR_CAPACITY)) {
      expect(marblePlacement.x - radius).toBeGreaterThanOrEqual(interior.left);
      expect(marblePlacement.x + radius).toBeLessThanOrEqual(interior.right);
      expect(marblePlacement.y + radius).toBeLessThanOrEqual(interior.bottom);
      expect(marblePlacement.y - radius).toBeGreaterThanOrEqual(interior.top);
    }
  });

  it('never overlaps two marbles', () => {
    const all = placeMarbles(JAR_CAPACITY);
    for (let i = 0; i < all.length; i += 1) {
      for (let j = i + 1; j < all.length; j += 1) {
        const a = all[i]!;
        const b = all[j]!;
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        expect(distance).toBeGreaterThanOrEqual(radius * 2);
      }
    }
  });

  it('puts a marble back where it was', () => {
    expect(placeMarbles(5)).toEqual(placeMarbles(30).slice(0, 5));
  });

  it('asks for nothing when the jar is empty', () => {
    expect(placeMarbles(0)).toEqual([]);
    expect(placeMarbles(-3)).toEqual([]);
  });

  it('turns each swirl its own way, the same way every time', () => {
    expect(swirlSeed('abc')).toBe(swirlSeed('abc'));
    expect(swirlSeed('abc')).not.toBe(swirlSeed('abd'));
    expect(swirlSeed('')).toBeGreaterThanOrEqual(0);
    expect(swirlSeed('a-very-long-marble-id-00000')).toBeLessThan(360);
  });
});
