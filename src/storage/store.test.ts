import { beforeEach, describe, expect, it } from 'vitest';
import { createLocalStore } from './local';
import { createMemoryStore } from './memory';
import type {
  CardDrawRecord,
  Checkin,
  ClearPathStore,
  KeyValueStorage,
  Manifestation,
} from './types';

/** A stand-in for window.localStorage, so these tests need no DOM. */
function fakeStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

function manifestation(id: string, userId: string): Manifestation {
  return {
    id,
    userId,
    woop: {
      wish: '每週跑三次',
      outcome: '睡得比較好',
      obstacle: '下班太累',
      plan: { cue: '下班回到家', action: '換上跑鞋' },
    },
    startDate: '2026-12-01',
    createdAt: `2026-12-01T0${id.length}:00:00.000Z`,
  };
}

function checkin(id: string, userId: string, manifestationId: string, date: string): Checkin {
  return { id, userId, manifestationId, date, note: '走了十分鐘' };
}

function cardDraw(
  userId: string,
  date: string,
  shown: string[],
  doneCardId: string | null = null,
): CardDrawRecord {
  return { userId, date, shown, doneCardId };
}

const stores: ReadonlyArray<[string, () => ClearPathStore]> = [
  ['memory store', createMemoryStore],
  ['local store', () => createLocalStore(fakeStorage())],
];

describe.each(stores)('%s', (_name, create) => {
  let store: ClearPathStore;

  beforeEach(() => {
    store = create();
  });

  it('round-trips a 顯化', async () => {
    const record = manifestation('m1', 'user-a');
    await store.saveManifestation(record);
    expect(await store.getManifestation('user-a', 'm1')).toEqual(record);
    expect(await store.listManifestations('user-a')).toEqual([record]);
  });

  it('overwrites rather than duplicates on save', async () => {
    await store.saveManifestation(manifestation('m1', 'user-a'));
    const edited = {
      ...manifestation('m1', 'user-a'),
      woop: {
        ...manifestation('m1', 'user-a').woop,
        wish: '每週跑四次',
      },
    };
    await store.saveManifestation(edited);
    const all = await store.listManifestations('user-a');
    expect(all).toHaveLength(1);
    expect(all[0]?.woop.wish).toBe('每週跑四次');
  });

  it('returns footprints in date order', async () => {
    await store.saveManifestation(manifestation('m1', 'user-a'));
    await store.recordCheckin(checkin('c2', 'user-a', 'm1', '2026-12-03'));
    await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01'));
    expect((await store.listCheckins('user-a', 'm1')).map((c) => c.date)).toEqual([
      '2026-12-01',
      '2026-12-03',
    ]);
  });

  it('keeps footprints of other 顯化 out', async () => {
    await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01'));
    await store.recordCheckin(checkin('c2', 'user-a', 'm2', '2026-12-01'));
    expect(await store.listCheckins('user-a', 'm1')).toHaveLength(1);
  });

  it('deletes a 顯化 with its footprints', async () => {
    await store.saveManifestation(manifestation('m1', 'user-a'));
    await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01'));
    await store.deleteManifestation('user-a', 'm1');
    expect(await store.getManifestation('user-a', 'm1')).toBeNull();
    expect(await store.listCheckins('user-a', 'm1')).toEqual([]);
  });

  it('round-trips the day\u2019s draw', async () => {
    const record = cardDraw('user-a', '2026-12-02', ['if-then-one-line']);
    await store.saveCardDraw(record);
    expect(await store.getCardDraw('user-a', '2026-12-02')).toEqual(record);
  });

  it('has no draw for a day that was never opened', async () => {
    expect(await store.getCardDraw('user-a', '2026-12-02')).toBeNull();
  });

  it('keeps one row a day, so a redraw replaces rather than appends', async () => {
    await store.saveCardDraw(cardDraw('user-a', '2026-12-02', ['if-then-one-line']));
    await store.saveCardDraw(
      cardDraw('user-a', '2026-12-02', ['if-then-one-line', 'record-one-line']),
    );
    const all = await store.listCardDraws('user-a');
    expect(all).toHaveLength(1);
    expect(all[0]?.shown).toEqual(['if-then-one-line', 'record-one-line']);
  });

  it('lists draws oldest first', async () => {
    await store.saveCardDraw(cardDraw('user-a', '2026-12-05', ['c']));
    await store.saveCardDraw(cardDraw('user-a', '2026-12-01', ['a']));
    expect((await store.listCardDraws('user-a')).map((day) => day.date)).toEqual([
      '2026-12-01',
      '2026-12-05',
    ]);
  });

  it('keeps the marble on the day it was dropped', async () => {
    await store.saveCardDraw(cardDraw('user-a', '2026-12-01', ['a'], 'a'));
    await store.saveCardDraw(cardDraw('user-a', '2026-12-02', ['b']));
    const all = await store.listCardDraws('user-a');
    expect(all.map((day) => day.doneCardId)).toEqual(['a', null]);
  });

  describe('user B cannot reach user A data', () => {
    beforeEach(async () => {
      await store.saveManifestation(manifestation('m1', 'user-a'));
      await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01'));
    });

    it('cannot read it by id', async () => {
      expect(await store.getManifestation('user-b', 'm1')).toBeNull();
    });

    it('cannot list it', async () => {
      expect(await store.listManifestations('user-b')).toEqual([]);
    });

    it('cannot list its footprints', async () => {
      expect(await store.listCheckins('user-b', 'm1')).toEqual([]);
    });

    it('cannot delete it', async () => {
      await store.deleteManifestation('user-b', 'm1');
      expect(await store.getManifestation('user-a', 'm1')).not.toBeNull();
      expect(await store.listCheckins('user-a', 'm1')).toHaveLength(1);
    });

    it('cannot read the card user A drew', async () => {
      await store.saveCardDraw(
        cardDraw('user-a', '2026-12-02', ['if-then-one-line'], 'if-then-one-line'),
      );
      expect(await store.getCardDraw('user-b', '2026-12-02')).toBeNull();
      expect(await store.listCardDraws('user-b')).toEqual([]);
    });

    it('cannot overwrite the card user A drew', async () => {
      await store.saveCardDraw(cardDraw('user-a', '2026-12-02', ['if-then-one-line']));
      await store.saveCardDraw(cardDraw('user-b', '2026-12-02', ['record-one-line']));
      expect((await store.getCardDraw('user-a', '2026-12-02'))?.shown).toEqual([
        'if-then-one-line',
      ]);
    });
  });
});

describe('local store', () => {
  it('falls back to empty when storage holds something unreadable', async () => {
    const storage = fakeStorage();
    storage.setItem('clearpath/v1', 'not json');
    expect(await createLocalStore(storage).listManifestations('user-a')).toEqual([]);
  });

  it('survives a snapshot missing its arrays', async () => {
    const storage = fakeStorage();
    storage.setItem('clearpath/v1', '{"manifestations":null}');
    const store = createLocalStore(storage);
    expect(await store.listManifestations('user-a')).toEqual([]);
    expect(await store.listCheckins('user-a', 'm1')).toEqual([]);
    expect(await store.listCardDraws('user-a')).toEqual([]);
  });

  it('persists across store instances built on the same storage', async () => {
    const storage = fakeStorage();
    await createLocalStore(storage).saveManifestation(manifestation('m1', 'user-a'));
    expect(await createLocalStore(storage).getManifestation('user-a', 'm1')).not.toBeNull();
  });
});
