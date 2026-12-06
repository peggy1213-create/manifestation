import { describe, expect, it } from 'vitest';
import { SLOT_COUNT, isSlot, nextFreeSlot, slots } from './slots';

describe('the id pool /app/[id] is built from', () => {
  it('is the pool the static export writes out', () => {
    expect(slots).toHaveLength(SLOT_COUNT);
    expect(slots[0]).toBe('m1');
    expect(slots.at(-1)).toBe(`m${SLOT_COUNT}`);
    expect(new Set(slots).size).toBe(SLOT_COUNT);
  });

  it('turns away an id that has no page', () => {
    expect(isSlot('m1')).toBe(true);
    expect(isSlot('m0')).toBe(false);
    expect(isSlot(`m${SLOT_COUNT + 1}`)).toBe(false);
    expect(isSlot(undefined)).toBe(false);
    expect(isSlot('../etc')).toBe(false);
  });

  it('hands out the lowest free one, and fills a gap left by a deletion', () => {
    expect(nextFreeSlot([])).toBe('m1');
    expect(nextFreeSlot(['m1', 'm2'])).toBe('m3');
    expect(nextFreeSlot(['m1', 'm3'])).toBe('m2');
  });

  it('says so rather than inventing one when the pool is full', () => {
    expect(nextFreeSlot(slots)).toBeNull();
  });
});
