import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryStore } from './memory';
import { dropRehearsalMarble } from './marbles';
import type { ClearPathStore } from './types';

describe('dropping the amber marble a rehearsal earns', () => {
  let store: ClearPathStore;

  beforeEach(() => {
    store = createMemoryStore();
  });

  it('adds one the first time the rehearsal is finished today', async () => {
    const drop = await dropRehearsalMarble(store, {
      userId: 'local',
      manifestationId: 'w1',
      date: '2026-12-06',
    });
    expect(drop.added).toBe(true);
    expect(drop.marbles).toHaveLength(1);
    expect(drop.marbles[0]).toMatchObject({ kind: 'rehearsal', date: '2026-12-06' });
  });

  it('adds nothing more when the day already has one', async () => {
    const where = { userId: 'local', manifestationId: 'w1', date: '2026-12-06' };
    await dropRehearsalMarble(store, where);
    const second = await dropRehearsalMarble(store, where);
    expect(second.added).toBe(false);
    expect(second.marbles).toHaveLength(1);
  });

  it('adds one again the next day', async () => {
    await dropRehearsalMarble(store, {
      userId: 'local',
      manifestationId: 'w1',
      date: '2026-12-06',
    });
    const next = await dropRehearsalMarble(store, {
      userId: 'local',
      manifestationId: 'w1',
      date: '2026-12-07',
    });
    expect(next.added).toBe(true);
    expect(next.marbles).toHaveLength(2);
  });

  it('keeps each 顯化 to its own jar', async () => {
    await dropRehearsalMarble(store, {
      userId: 'local',
      manifestationId: 'w1',
      date: '2026-12-06',
    });
    const other = await dropRehearsalMarble(store, {
      userId: 'local',
      manifestationId: 'w2',
      date: '2026-12-06',
    });
    expect(other.marbles).toHaveLength(1);
  });

  it('cannot reach another user jar', async () => {
    await dropRehearsalMarble(store, {
      userId: 'user-a',
      manifestationId: 'w1',
      date: '2026-12-06',
    });
    expect(await store.listMarbles('user-b', 'w1')).toEqual([]);
  });
});
