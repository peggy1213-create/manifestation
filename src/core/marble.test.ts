import { describe, expect, it } from 'vitest';
import {
  MARBLE_KINDS,
  daysSinceStepMarble,
  hasMarbleOn,
  lastMarbleDate,
  makeMarble,
  marblesOfKind,
  marblesOn,
  openKindsOn,
  recordedDates,
  type Marble,
} from './marble';

function marble(id: string, date: string, kind: Marble['kind'] = 'step'): Marble {
  return makeMarble(id, { date, kind });
}

describe('makeMarble', () => {
  it('trims the note and keeps it optional', () => {
    expect(makeMarble('m1', { date: '2026-12-01', kind: 'step', note: '  走了十分鐘 ' }).note).toBe(
      '走了十分鐘',
    );
    expect(makeMarble('m1', { date: '2026-12-01', kind: 'step' }).note).toBe('');
  });

  it('keeps stepIndex only on a step marble', () => {
    expect(makeMarble('m1', { date: '2026-12-01', kind: 'step', stepIndex: 2 }).stepIndex).toBe(2);
    expect(
      makeMarble('m1', { date: '2026-12-01', kind: 'rehearsal', stepIndex: 2 }).stepIndex,
    ).toBeNull();
  });

  it('keeps cardId only on a card marble', () => {
    expect(
      makeMarble('m1', { date: '2026-12-01', kind: 'card', cardId: 'rest-counts' }).cardId,
    ).toBe('rest-counts');
    expect(
      makeMarble('m1', { date: '2026-12-01', kind: 'step', cardId: 'rest-counts' }).cardId,
    ).toBeNull();
  });
});

describe('hasMarbleOn', () => {
  const marbles = [marble('m1', '2026-12-01', 'step'), marble('m2', '2026-12-01', 'card')];

  it('is true only for that kind on that day', () => {
    expect(hasMarbleOn(marbles, '2026-12-01', 'step')).toBe(true);
    expect(hasMarbleOn(marbles, '2026-12-01', 'rehearsal')).toBe(false);
    expect(hasMarbleOn(marbles, '2026-12-02', 'step')).toBe(false);
  });
});

describe('openKindsOn', () => {
  it('lists the kinds a day can still hold', () => {
    expect(openKindsOn([], '2026-12-01')).toEqual([...MARBLE_KINDS]);
    expect(openKindsOn([marble('m1', '2026-12-01', 'step')], '2026-12-01')).toEqual([
      'card',
      'rehearsal',
    ]);
    const all = MARBLE_KINDS.map((kind, index) => marble(`m${index}`, '2026-12-01', kind));
    expect(openKindsOn(all, '2026-12-01')).toEqual([]);
  });
});

describe('marblesOn and marblesOfKind', () => {
  const marbles = [
    marble('m1', '2026-12-01', 'step'),
    marble('m2', '2026-12-01', 'card'),
    marble('m3', '2026-12-02', 'step'),
  ];

  it('filters by day and by kind', () => {
    expect(marblesOn(marbles, '2026-12-01').map((m) => m.id)).toEqual(['m1', 'm2']);
    expect(marblesOfKind(marbles, 'step').map((m) => m.id)).toEqual(['m1', 'm3']);
  });
});

describe('lastMarbleDate', () => {
  it('is the latest date of that kind, whatever order they arrived in', () => {
    const marbles = [
      marble('m3', '2026-12-05', 'step'),
      marble('m1', '2026-12-01', 'step'),
      marble('m2', '2026-12-09', 'card'),
    ];
    expect(lastMarbleDate(marbles, 'step')).toBe('2026-12-05');
    expect(lastMarbleDate(marbles, 'card')).toBe('2026-12-09');
    expect(lastMarbleDate(marbles, 'rehearsal')).toBeNull();
  });
});

describe('daysSinceStepMarble', () => {
  it('counts from the last step marble', () => {
    const marbles = [marble('m1', '2026-12-01'), marble('m2', '2026-12-03')];
    expect(daysSinceStepMarble(marbles, '2026-12-01', '2026-12-06')).toBe(3);
  });

  it('counts from the start date when there has never been one', () => {
    expect(daysSinceStepMarble([], '2026-12-01', '2026-12-04')).toBe(3);
  });

  it('ignores marbles of other kinds', () => {
    const marbles = [marble('m1', '2026-12-05', 'card')];
    expect(daysSinceStepMarble(marbles, '2026-12-01', '2026-12-06')).toBe(5);
  });

  it('is null before the path starts', () => {
    expect(daysSinceStepMarble([], '2026-12-10', '2026-12-01')).toBeNull();
  });
});

describe('recordedDates', () => {
  it('gives each day once, in order, whatever the kinds', () => {
    const marbles = [
      marble('m1', '2026-12-03', 'step'),
      marble('m2', '2026-12-01', 'card'),
      marble('m3', '2026-12-01', 'rehearsal'),
    ];
    expect(recordedDates(marbles)).toEqual(['2026-12-01', '2026-12-03']);
  });
});
