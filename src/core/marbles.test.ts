import { describe, expect, it } from 'vitest';
import { countMarbles, hasMarbleOn, marbleId, type MarbleLike } from './marbles';

const on = (date: string): MarbleLike => ({
  id: marbleId({ manifestationId: 'w1', date, kind: 'rehearsal' }),
  manifestationId: 'w1',
  date,
  kind: 'rehearsal',
});

describe('marble ids', () => {
  it('are the same for the same 顯化 on the same day', () => {
    expect(marbleId({ manifestationId: 'w1', date: '2026-12-06', kind: 'rehearsal' })).toBe(
      marbleId({ manifestationId: 'w1', date: '2026-12-06', kind: 'rehearsal' }),
    );
  });

  it('differ by day and by 顯化', () => {
    const a = marbleId({ manifestationId: 'w1', date: '2026-12-06', kind: 'rehearsal' });
    expect(a).not.toBe(marbleId({ manifestationId: 'w1', date: '2026-12-07', kind: 'rehearsal' }));
    expect(a).not.toBe(marbleId({ manifestationId: 'w2', date: '2026-12-06', kind: 'rehearsal' }));
  });
});

describe('reading a jar', () => {
  it('knows whether today already has its amber marble', () => {
    const jar = [on('2026-12-05'), on('2026-12-06')];
    expect(hasMarbleOn(jar, '2026-12-06')).toBe(true);
    expect(hasMarbleOn(jar, '2026-12-07')).toBe(false);
  });

  it('counts what is in it', () => {
    expect(countMarbles([on('2026-12-05'), on('2026-12-06')])).toBe(2);
    expect(countMarbles([on('2026-12-05')], 'rehearsal')).toBe(1);
    expect(countMarbles([])).toBe(0);
  });
});
