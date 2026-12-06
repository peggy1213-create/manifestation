import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, isIsoDate, toUtcDate } from './date';

describe('isIsoDate', () => {
  it('accepts a real calendar day', () => {
    expect(isIsoDate('2026-12-03')).toBe(true);
  });

  it('rejects a day that does not exist', () => {
    expect(isIsoDate('2026-02-30')).toBe(false);
  });

  it('rejects anything that is not YYYY-MM-DD', () => {
    expect(isIsoDate('2026-12-3')).toBe(false);
    expect(isIsoDate('03/12/2026')).toBe(false);
    expect(isIsoDate('')).toBe(false);
  });
});

describe('daysBetween', () => {
  it('counts whole days forward', () => {
    expect(daysBetween('2026-12-01', '2026-12-03')).toBe(2);
  });

  it('is negative backwards', () => {
    expect(daysBetween('2026-12-03', '2026-12-01')).toBe(-2);
  });

  it('crosses a month and a leap day', () => {
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  });

  it('throws on a bad date', () => {
    expect(() => daysBetween('2026-13-01', '2026-12-01')).toThrow(RangeError);
  });
});

describe('addDays', () => {
  it('moves forward across a month boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('moves backward', () => {
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
});

describe('toUtcDate', () => {
  it('pins a stored day to UTC midnight, so formatting cannot move it', () => {
    expect(toUtcDate('2026-12-06').toISOString()).toBe('2026-12-06T00:00:00.000Z');
  });

  it("is why a stored day is formatted in UTC and not in the reader's zone", () => {
    const day = toUtcDate('2026-12-06');
    const shown = (timeZone: string) =>
      new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(day);

    expect(shown('UTC')).toBe('2026-12-06');
    // The same instant read in the reader's own zone is a different day, which
    // is the bug this helper exists to make impossible.
    expect(shown('Pacific/Honolulu')).toBe('2026-12-05');
  });

  it('refuses something that is not a day', () => {
    expect(() => toUtcDate('2026-02-30')).toThrow(RangeError);
  });
});
