import { describe, expect, it } from 'vitest';
import {
  JAR_CAPACITY,
  allMarbles,
  isFull,
  isSealed,
  needsLabel,
  newJar,
  openJar,
  placeMarble,
  sealJar,
  shelf,
  type Jar,
} from './jar';
import { makeMarble, type Marble, type MarbleKind } from './marble';
import { addDays } from './date';

const START = '2026-12-01';

function marbleOnDay(day: number, kind: MarbleKind = 'step'): Marble {
  const date = addDays(START, day);
  return makeMarble(`m-${kind}-${day}`, { date, kind });
}

/** Fills jars one step marble a day, through as many jars as it takes. */
function fill(count: number): Jar[] {
  let jars: Jar[] = [];
  for (let day = 0; day < count; day += 1) {
    const result = placeMarble(jars, marbleOnDay(day), `jar-${jars.length + 1}`);
    if (result.status === 'added') jars = result.jars;
  }
  return jars;
}

describe('JAR_CAPACITY', () => {
  it('is 30 marbles', () => {
    expect(JAR_CAPACITY).toBe(30);
  });
});

describe('placeMarble', () => {
  it('opens the first jar on the first marble', () => {
    const result = placeMarble([], marbleOnDay(0), 'jar-1');
    expect(result.status).toBe('added');
    if (result.status !== 'added') return;
    expect(result.jars).toHaveLength(1);
    expect(result.jars[0]?.marbles).toHaveLength(1);
    expect(result.jarId).toBe('jar-1');
  });

  it('refuses a second marble of the same kind on the same day', () => {
    const jars = fill(1);
    const result = placeMarble(jars, makeMarble('other', { date: START, kind: 'step' }), 'jar-2');
    expect(result).toEqual({ status: 'duplicate', date: START, kind: 'step' });
  });

  it('allows a different kind on the same day', () => {
    const jars = fill(1);
    const result = placeMarble(jars, marbleOnDay(0, 'card'), 'jar-2');
    expect(result.status).toBe('added');
    if (result.status !== 'added') return;
    expect(allMarbles(result.jars)).toHaveLength(2);
    expect(result.jars).toHaveLength(1);
  });

  it('holds the rule across jars, not just the open one', () => {
    const jars = fill(JAR_CAPACITY + 1);
    expect(jars).toHaveLength(2);
    const repeat = makeMarble('again', { date: START, kind: 'step' });
    expect(placeMarble(jars, repeat, 'jar-3').status).toBe('duplicate');
  });

  it('fills a jar to 30 and then opens the next one', () => {
    const jars = fill(JAR_CAPACITY);
    expect(jars).toHaveLength(1);
    expect(isFull(jars[0]!)).toBe(true);

    const next = fill(JAR_CAPACITY + 1);
    expect(next).toHaveLength(2);
    expect(next[0]?.marbles).toHaveLength(JAR_CAPACITY);
    expect(next[1]?.marbles).toHaveLength(1);
  });

  it('never removes a marble', () => {
    const jars = fill(JAR_CAPACITY + 5);
    expect(allMarbles(jars)).toHaveLength(JAR_CAPACITY + 5);
  });

  it('skips a sealed jar even when it has room', () => {
    const sealed = sealJar(fill(3), 'jar-1', '開始的三天', '2026-12-04T00:00:00.000Z');
    expect(sealed.status).toBe('sealed');
    if (sealed.status !== 'sealed') return;
    const result = placeMarble(sealed.jars, marbleOnDay(10), 'jar-2');
    expect(result.status).toBe('added');
    if (result.status !== 'added') return;
    expect(result.jarId).toBe('jar-2');
    expect(result.jars[0]?.marbles).toHaveLength(3);
  });
});

describe('needsLabel', () => {
  it('asks for a label exactly when a jar is full and unsealed', () => {
    expect(needsLabel(newJar('jar-1'))).toBe(false);
    const full = fill(JAR_CAPACITY)[0]!;
    expect(needsLabel(full)).toBe(true);
    const sealed = sealJar([full], full.id, '第一罐', '2026-12-31T00:00:00.000Z');
    if (sealed.status !== 'sealed') throw new Error('expected a sealed jar');
    expect(needsLabel(sealed.jars[0]!)).toBe(false);
  });
});

describe('sealJar', () => {
  it('names a full jar and moves it to the shelf', () => {
    const result = sealJar(
      fill(JAR_CAPACITY),
      'jar-1',
      '  每天走一段  ',
      '2026-12-31T00:00:00.000Z',
    );
    expect(result.status).toBe('sealed');
    if (result.status !== 'sealed') return;
    const jar = result.jars[0]!;
    expect(jar.label).toBe('每天走一段');
    expect(isSealed(jar)).toBe(true);
    expect(shelf(result.jars)).toHaveLength(1);
  });

  it('seals a jar that is not full, for a 顯化 that comes to rest early', () => {
    expect(sealJar(fill(12), 'jar-1', '走到這裡', '2026-12-31T00:00:00.000Z').status).toBe(
      'sealed',
    );
  });

  it('needs a label', () => {
    expect(sealJar(fill(5), 'jar-1', '   ', '2026-12-31T00:00:00.000Z')).toEqual({
      status: 'labelEmpty',
    });
  });

  it('will not seal an empty jar, a missing jar, or one already sealed', () => {
    expect(sealJar([newJar('jar-1')], 'jar-1', '空的', 'now')).toEqual({ status: 'empty' });
    expect(sealJar(fill(1), 'jar-9', '不存在', 'now')).toEqual({ status: 'missing' });
    const once = sealJar(fill(1), 'jar-1', '第一天', 'now');
    if (once.status !== 'sealed') throw new Error('expected a sealed jar');
    expect(sealJar(once.jars, 'jar-1', '再一次', 'now')).toEqual({ status: 'alreadySealed' });
  });
});

describe('openJar and shelf', () => {
  it('finds the jar being filled', () => {
    expect(openJar([])).toBeNull();
    expect(openJar(fill(1))?.id).toBe('jar-1');
    expect(openJar(fill(JAR_CAPACITY))).toBeNull();
    expect(openJar(fill(JAR_CAPACITY + 1))?.id).toBe('jar-2');
  });

  it('puts the shelf in the order jars were sealed', () => {
    const first = sealJar(fill(JAR_CAPACITY + 1), 'jar-1', '第一罐', '2027-01-05T00:00:00.000Z');
    if (first.status !== 'sealed') throw new Error('expected a sealed jar');
    const second = sealJar(first.jars, 'jar-2', '第二罐', '2027-01-02T00:00:00.000Z');
    if (second.status !== 'sealed') throw new Error('expected a sealed jar');
    expect(shelf(second.jars).map((jar) => jar.label)).toEqual(['第二罐', '第一罐']);
  });
});
