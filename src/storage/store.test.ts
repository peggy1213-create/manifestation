import { beforeEach, describe, expect, it } from 'vitest';
import { addTile, emptyBoard, setOutOfMyHands } from '@/core/board';
import { createLocalStore } from './local';
import { createMemoryStore } from './memory';
import type { Checkin, ClearPathStore, KeyValueStorage, Manifestation } from './types';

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

function board(userId: string, manifestationId: string) {
  return addTile(emptyBoard(userId, manifestationId), 'tile-1', {
    zone: 'process',
    text: '換上跑鞋',
    when: '下班回到家',
  });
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

  it('deletes a 顯化 with its footprints and its board', async () => {
    await store.saveManifestation(manifestation('m1', 'user-a'));
    await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01'));
    await store.saveBoard(board('user-a', 'm1'));
    await store.deleteManifestation('user-a', 'm1');
    expect(await store.getManifestation('user-a', 'm1')).toBeNull();
    expect(await store.listCheckins('user-a', 'm1')).toEqual([]);
    expect(await store.getBoard('user-a', 'm1')).toBeNull();
  });

  it('has no board until something is put on one', async () => {
    expect(await store.getBoard('user-a', 'm1')).toBeNull();
  });

  it('round-trips a 顯化板', async () => {
    const record = board('user-a', 'm1');
    await store.saveBoard(record);
    expect(await store.getBoard('user-a', 'm1')).toEqual(record);
  });

  it('overwrites the board of one 顯化 rather than keeping two', async () => {
    await store.saveBoard(board('user-a', 'm1'));
    await store.saveBoard(setOutOfMyHands(board('user-a', 'm1'), '會不會下雨'));
    const saved = await store.getBoard('user-a', 'm1');
    expect(saved?.outOfMyHands).toBe('會不會下雨');
    expect(saved?.tiles).toHaveLength(1);
  });

  it('keeps the board of another 顯化 apart', async () => {
    await store.saveBoard(board('user-a', 'm1'));
    expect(await store.getBoard('user-a', 'm2')).toBeNull();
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

    it('cannot read its board', async () => {
      await store.saveBoard(board('user-a', 'm1'));
      expect(await store.getBoard('user-b', 'm1')).toBeNull();
    });

    it('cannot write over its board', async () => {
      await store.saveBoard(board('user-a', 'm1'));
      await store.saveBoard(setOutOfMyHands(board('user-b', 'm1'), '別人的板'));
      expect((await store.getBoard('user-a', 'm1'))?.outOfMyHands).toBe('');
    });

    it('cannot delete it', async () => {
      await store.deleteManifestation('user-b', 'm1');
      expect(await store.getManifestation('user-a', 'm1')).not.toBeNull();
      expect(await store.listCheckins('user-a', 'm1')).toHaveLength(1);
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
    expect(await store.getBoard('user-a', 'm1')).toBeNull();
  });

  it('persists across store instances built on the same storage', async () => {
    const storage = fakeStorage();
    await createLocalStore(storage).saveManifestation(manifestation('m1', 'user-a'));
    expect(await createLocalStore(storage).getManifestation('user-a', 'm1')).not.toBeNull();
  });
});
