import { describe, expect, it } from 'vitest';
import { CYCLE_LENGTH_DAYS } from './cycle';
import {
  JARS_PER_CYCLE,
  JAR_CAPACITY,
  isMarbleKind,
  jarStateFor,
  marbleKinds,
  marblesByWeek,
  recordedDates,
  tallyByKind,
  weekOfPractice,
  weeksSinceStart,
  type Marble,
} from './jar';

const START = '2026-01-01';

function marble(date: string, kind: Marble['kind'] = 'step'): Marble {
  return { date, kind };
}

describe('jar capacity', () => {
  it('fills three jars over the 66-day path', () => {
    expect(JAR_CAPACITY).toBe(22);
    expect(JARS_PER_CYCLE).toBe(3);
    expect(JAR_CAPACITY * JARS_PER_CYCLE).toBe(CYCLE_LENGTH_DAYS);
  });
});

describe('jarStateFor', () => {
  it('starts empty', () => {
    expect(jarStateFor(0)).toEqual({ total: 0, filled: 0, inCurrentJar: 0, capacity: 22 });
  });

  it('counts a part-filled jar', () => {
    expect(jarStateFor(5)).toMatchObject({ filled: 0, inCurrentJar: 5 });
  });

  it('puts a full jar on the shelf and starts the next one empty', () => {
    expect(jarStateFor(22)).toMatchObject({ filled: 1, inCurrentJar: 0 });
    expect(jarStateFor(23)).toMatchObject({ filled: 1, inCurrentJar: 1 });
    expect(jarStateFor(66)).toMatchObject({ filled: 3, inCurrentJar: 0 });
  });

  it('keeps going past the path rather than capping', () => {
    // Nothing here is a countdown: someone who practises twice a day for 66
    // days has more marbles than days, and that is not an error state.
    expect(jarStateFor(100)).toMatchObject({ filled: 4, inCurrentJar: 12 });
  });

  it('refuses to invent marbles from nonsense', () => {
    expect(jarStateFor(-3)).toMatchObject({ total: 0, filled: 0 });
    expect(jarStateFor(2.7)).toMatchObject({ total: 2 });
  });
});

describe('weekOfPractice', () => {
  it('counts week 1 as days 1 to 7', () => {
    expect(weekOfPractice(START, '2026-01-01')).toBe(1);
    expect(weekOfPractice(START, '2026-01-07')).toBe(1);
    expect(weekOfPractice(START, '2026-01-08')).toBe(2);
  });

  it('never returns a week 0, however the clock is read', () => {
    expect(weekOfPractice(START, '2025-12-31')).toBe(1);
  });

  it('reaches week 10 at the end of the path', () => {
    expect(weeksSinceStart(START, '2026-03-07')).toBe(10);
  });
});

describe('tallyByKind', () => {
  it('counts each kind and leaves the rest at zero', () => {
    const tally = tallyByKind([
      marble('2026-01-01', 'step'),
      marble('2026-01-01', 'rehearsal'),
      marble('2026-01-02', 'step'),
    ]);
    expect(tally).toEqual({ step: 2, rehearsal: 1, adjust: 0 });
  });

  it('covers every kind the app can store', () => {
    expect(Object.keys(tallyByKind([])).sort()).toEqual([...marbleKinds].sort());
  });
});

describe('isMarbleKind', () => {
  it('accepts the three kinds and nothing else', () => {
    for (const kind of marbleKinds) expect(isMarbleKind(kind)).toBe(true);
    // Imported backups are the realistic source of a bad kind.
    for (const value of ['streak', '', null, undefined, 7, {}]) {
      expect(isMarbleKind(value)).toBe(false);
    }
  });
});

describe('marblesByWeek', () => {
  const marbles = [
    marble('2026-01-01', 'step'),
    marble('2026-01-02', 'rehearsal'),
    marble('2026-01-02', 'step'),
    // Nothing at all in week 2.
    marble('2026-01-15', 'adjust'),
  ];

  it('reports every week up to the one in progress', () => {
    const weeks = marblesByWeek(START, '2026-01-16', marbles);
    expect(weeks.map((week) => week.week)).toEqual([1, 2, 3]);
  });

  it('keeps a quiet week in the picture instead of hiding it', () => {
    const weeks = marblesByWeek(START, '2026-01-16', marbles);
    expect(weeks[1]).toEqual({ week: 2, counts: { step: 0, rehearsal: 0, adjust: 0 }, total: 0 });
  });

  it('counts by kind within each week', () => {
    const weeks = marblesByWeek(START, '2026-01-16', marbles);
    expect(weeks[0]).toMatchObject({ counts: { step: 2, rehearsal: 1, adjust: 0 }, total: 3 });
    expect(weeks[2]).toMatchObject({ counts: { step: 0, rehearsal: 0, adjust: 1 }, total: 1 });
  });

  it('gives week 1 on the first day, with nothing in it yet', () => {
    expect(marblesByWeek(START, START, [])).toEqual([
      { week: 1, counts: { step: 0, rehearsal: 0, adjust: 0 }, total: 0 },
    ]);
  });
});

describe('recordedDates', () => {
  it('gives each day once, in order, however many marbles it holds', () => {
    expect(
      recordedDates([
        marble('2026-01-03', 'step'),
        marble('2026-01-01', 'step'),
        marble('2026-01-01', 'rehearsal'),
      ]),
    ).toEqual(['2026-01-01', '2026-01-03']);
  });
});
