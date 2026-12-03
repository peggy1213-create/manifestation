import { describe, expect, it } from 'vitest';
import { todayIn } from './today';

describe('todayIn', () => {
  it('reads the local day, not the UTC day', () => {
    // 23:30 UTC is already the next day in Taipei (UTC+8).
    const instant = new Date('2026-12-03T23:30:00Z');
    expect(todayIn('UTC', instant)).toBe('2026-12-03');
    expect(todayIn('Asia/Taipei', instant)).toBe('2026-12-04');
  });

  it('reads the previous day for zones behind UTC', () => {
    // 00:30 UTC is still the day before in São Paulo (UTC-3).
    const instant = new Date('2026-12-04T00:30:00Z');
    expect(todayIn('America/Sao_Paulo', instant)).toBe('2026-12-03');
    expect(todayIn('UTC', instant)).toBe('2026-12-04');
  });

  it('agrees across zones in the middle of the UTC day', () => {
    const instant = new Date('2026-12-03T12:00:00Z');
    for (const zone of ['UTC', 'Asia/Taipei', 'Europe/Berlin', 'America/New_York']) {
      expect(todayIn(zone, instant)).toBe('2026-12-03');
    }
  });

  it('handles a zone with a half-hour offset', () => {
    expect(todayIn('Asia/Kolkata', new Date('2026-12-03T19:00:00Z'))).toBe('2026-12-04');
  });

  it('rejects a zone it cannot read', () => {
    expect(() => todayIn('Not/AZone')).toThrow();
  });
});
