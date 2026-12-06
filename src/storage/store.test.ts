import { beforeEach, describe, expect, it } from 'vitest';
import { createLocalStore, exportSnapshot, importSnapshot, STORAGE_KEY } from './local';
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
    steps: [{ what: '換上跑鞋', when: '下班回到家', where: '門口' }],
    likelihood: 7,
    status: 'walking',
    startDate: '2026-12-01',
    createdAt: `2026-12-01T0${id.length}:00:00.000Z`,
    updatedAt: `2026-12-01T0${id.length}:00:00.000Z`,
    releasedAt: null,
  };
}

function checkin(id: string, userId: string, manifestationId: string, date: string): Checkin {
  return { id, userId, manifestationId, date, note: '走了十分鐘' };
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
  });

  it('persists across store instances built on the same storage', async () => {
    const storage = fakeStorage();
    await createLocalStore(storage).saveManifestation(manifestation('m1', 'user-a'));
    expect(await createLocalStore(storage).getManifestation('user-a', 'm1')).not.toBeNull();
  });
});

describe('reading what an older build left behind', () => {
  it('fills in the fields a record was written without', async () => {
    const storage = fakeStorage();
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        manifestations: [
          {
            id: 'm1',
            userId: 'user-a',
            woop: { wish: '每週跑三次' },
            startDate: '2026-12-01',
            createdAt: '2026-12-01T00:00:00.000Z',
          },
        ],
      }),
    );

    const record = await createLocalStore(storage).getManifestation('user-a', 'm1');
    expect(record).toMatchObject({
      woop: { outcome: '', obstacle: '', plan: { cue: '', action: '' } },
      likelihood: null,
      // The WOOP is not whole, so it is still being written.
      status: 'draft',
      releasedAt: null,
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    expect(record?.steps).toEqual([{ what: '', when: '', where: '' }]);
  });

  it('drops an entry that is not a record at all', async () => {
    const storage = fakeStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify({ manifestations: [null, 7, { id: 'no-user' }] }));
    expect(await createLocalStore(storage).listManifestations('user-a')).toEqual([]);
  });
});

describe('backup', () => {
  it('writes out everything on the device and reads it back', async () => {
    const from = fakeStorage();
    const store = createLocalStore(from);
    await store.saveManifestation(manifestation('m1', 'user-a'));
    await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01'));

    const file = exportSnapshot(from);
    expect(JSON.parse(file)).toMatchObject({ app: 'clearpath', version: 1 });

    const to = fakeStorage();
    expect(importSnapshot(to, file)).toEqual({ manifestations: 1, checkins: 1 });
    expect(await createLocalStore(to).getManifestation('user-a', 'm1')).toEqual(
      manifestation('m1', 'user-a'),
    );
  });

  it('refuses a file that is not one of ours, and changes nothing', async () => {
    const storage = fakeStorage();
    await createLocalStore(storage).saveManifestation(manifestation('m1', 'user-a'));

    expect(importSnapshot(storage, 'not json')).toBeNull();
    expect(importSnapshot(storage, '{"hello":"world"}')).toBeNull();
    expect(await createLocalStore(storage).listManifestations('user-a')).toHaveLength(1);
  });
});
