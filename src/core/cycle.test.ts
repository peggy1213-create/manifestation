import { describe, expect, it } from 'vitest';
import { buildCycle, CYCLE_LENGTH_DAYS, cycleEndDate, dayOfCycle, footprintCount } from './cycle';

const START = '2026-12-01';

describe('CYCLE_LENGTH_DAYS', () => {
  it('is 66 days', () => {
    expect(CYCLE_LENGTH_DAYS).toBe(66);
  });
});

describe('dayOfCycle', () => {
  it('counts the start date as day 1', () => {
    expect(dayOfCycle(START, START)).toBe(1);
  });

  it('counts the last day as day 66', () => {
    expect(dayOfCycle(START, '2027-02-04')).toBe(66);
  });

  it('is null before the path starts', () => {
    expect(dayOfCycle(START, '2026-11-30')).toBeNull();
  });

  it('is null after the path ends', () => {
    expect(dayOfCycle(START, '2027-02-05')).toBeNull();
  });
});

describe('cycleEndDate', () => {
  it('is 65 days after the start, so the path spans 66 days inclusive', () => {
    expect(cycleEndDate(START)).toBe('2027-02-04');
  });
});

describe('buildCycle', () => {
  it('always has 66 days, numbered 1 to 66', () => {
    const cycle = buildCycle(START, '2026-12-05');
    expect(cycle).toHaveLength(66);
    expect(cycle[0]?.day).toBe(1);
    expect(cycle[65]?.day).toBe(66);
    expect(cycle[65]?.date).toBe('2027-02-04');
  });

  it('marks recorded, today, missed and upcoming days', () => {
    const cycle = buildCycle(START, '2026-12-03', ['2026-12-01']);
    expect(cycle[0]?.status).toBe('recorded');
    expect(cycle[1]?.status).toBe('missed');
    expect(cycle[2]?.status).toBe('today');
    expect(cycle[3]?.status).toBe('upcoming');
  });

  it('prefers recorded over today, so writing it down shows at once', () => {
    const cycle = buildCycle(START, '2026-12-03', ['2026-12-03']);
    expect(cycle[2]?.status).toBe('recorded');
  });

  it('ignores dates outside the path and duplicates', () => {
    const cycle = buildCycle(START, '2026-12-03', [
      '2026-11-30',
      '2027-03-01',
      '2026-12-01',
      '2026-12-01',
    ]);
    expect(footprintCount(cycle)).toBe(1);
  });

  it('leaves every day upcoming before the path starts', () => {
    const cycle = buildCycle(START, '2026-11-20');
    expect(cycle.every((day) => day.status === 'upcoming')).toBe(true);
  });

  it('never marks a day as today once the path is over', () => {
    const cycle = buildCycle(START, '2027-03-01');
    expect(cycle.some((day) => day.status === 'today')).toBe(false);
    expect(cycle.every((day) => day.status === 'missed')).toBe(true);
  });
});

describe('footprintCount', () => {
  it('counts only recorded days', () => {
    const cycle = buildCycle(START, '2026-12-10', ['2026-12-01', '2026-12-04']);
    expect(footprintCount(cycle)).toBe(2);
  });
});
