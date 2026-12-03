import { describe, expect, it } from 'vitest';
import { createRandom, hashSeed, pickWeighted } from './rng';

describe('createRandom', () => {
  it('gives the same sequence for the same seed', () => {
    const first = createRandom('a-seed');
    const second = createRandom('a-seed');
    expect([first(), first(), first()]).toEqual([second(), second(), second()]);
  });

  it('gives a different sequence for a different seed', () => {
    expect(createRandom('one')()).not.toBe(createRandom('two')());
  });

  it('stays inside [0, 1)', () => {
    const random = createRandom(7);
    for (let i = 0; i < 500; i += 1) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('accepts a numeric seed, including zero', () => {
    expect(createRandom(0)()).toBe(createRandom(0)());
  });
});

describe('hashSeed', () => {
  it('is stable and unsigned', () => {
    expect(hashSeed('marble-3')).toBe(hashSeed('marble-3'));
    expect(hashSeed('marble-3')).toBeGreaterThanOrEqual(0);
  });
});

describe('pickWeighted', () => {
  const items = ['a', 'b', 'c'];

  it('never picks a zero-weight item', () => {
    const random = createRandom('weights');
    for (let i = 0; i < 200; i += 1) {
      expect(pickWeighted(items, (item) => (item === 'b' ? 0 : 1), random)).not.toBe('b');
    }
  });

  it('favours the heavier item', () => {
    const random = createRandom('weights');
    let heavy = 0;
    for (let i = 0; i < 1000; i += 1) {
      if (pickWeighted(items, (item) => (item === 'a' ? 8 : 1), random) === 'a') heavy += 1;
    }
    expect(heavy).toBeGreaterThan(700);
  });

  it('is null when nothing can be picked', () => {
    expect(pickWeighted(items, () => 0, createRandom(1))).toBeNull();
    expect(pickWeighted([], () => 1, createRandom(1))).toBeNull();
  });
});
