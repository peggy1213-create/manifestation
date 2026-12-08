import { beforeEach, describe, expect, it } from 'vitest';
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

function checkin(
  id: string,
  userId: string,
  manifestationId: string,
  date: string,
  kind: Checkin['kind'] = 'step',
): Checkin {
  return { id, userId, manifestationId, date, kind, note: '走了十分鐘' };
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

    it('cannot take a marble back out of it', async () => {
      await store.removeCheckin('user-b', 'c1');
      expect(await store.listCheckins('user-a', 'm1')).toHaveLength(1);
    });

    it('cannot export it', async () => {
      const backup = await store.exportAll('user-b');
      expect(backup.manifestations).toEqual([]);
      expect(backup.checkins).toEqual([]);
    });

    it('cannot delete it by deleting their own everything', async () => {
      await store.deleteEverything('user-b');
      expect(await store.getManifestation('user-a', 'm1')).not.toBeNull();
      expect(await store.listCheckins('user-a', 'm1')).toHaveLength(1);
    });

    it('cannot overwrite it by importing over the top', async () => {
      await store.importAll('user-b', {
        app: 'clearpath',
        version: 1,
        exportedAt: '2026-12-07T00:00:00.000Z',
        manifestations: [manifestation('m9', 'user-b')],
        checkins: [],
        settings: { soundOn: false },
      });
      expect(await store.getManifestation('user-a', 'm1')).not.toBeNull();
      expect(await store.listCheckins('user-a', 'm1')).toHaveLength(1);
    });
  });

  describe('marbles', () => {
    it('holds one marble per kind on the same day', async () => {
      await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01', 'step'));
      await store.recordCheckin(checkin('c2', 'user-a', 'm1', '2026-12-01', 'rehearsal'));
      const marbles = await store.listCheckins('user-a', 'm1');
      expect(marbles.map((record) => record.kind)).toEqual(['rehearsal', 'step']);
    });

    it('takes one back out without touching the others', async () => {
      await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01', 'step'));
      await store.recordCheckin(checkin('c2', 'user-a', 'm1', '2026-12-01', 'rehearsal'));
      await store.removeCheckin('user-a', 'c1');
      expect((await store.listCheckins('user-a', 'm1')).map((r) => r.id)).toEqual(['c2']);
    });
  });

  describe('settings', () => {
    it('starts with sound off', async () => {
      expect(await store.readSettings('user-a')).toEqual({ soundOn: false });
    });

    it('remembers a change', async () => {
      await store.saveSettings('user-a', { soundOn: true });
      expect(await store.readSettings('user-a')).toEqual({ soundOn: true });
    });
  });

  describe('export, import, delete everything', () => {
    beforeEach(async () => {
      await store.saveManifestation(manifestation('m1', 'user-a'));
      await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01', 'step'));
      await store.saveSettings('user-a', { soundOn: true });
    });

    it('exports a backup that says what it is', async () => {
      const backup = await store.exportAll('user-a');
      expect(backup.app).toBe('clearpath');
      expect(backup.version).toBe(1);
      expect(backup.manifestations).toHaveLength(1);
      expect(backup.checkins).toHaveLength(1);
      expect(backup.settings).toEqual({ soundOn: true });
    });

    it('restores a backup onto an empty device', async () => {
      const backup = await store.exportAll('user-a');
      const fresh = create();
      await fresh.importAll('user-a', backup);
      expect(await fresh.getManifestation('user-a', 'm1')).not.toBeNull();
      expect(await fresh.listCheckins('user-a', 'm1')).toHaveLength(1);
      expect(await fresh.readSettings('user-a')).toEqual({ soundOn: true });
    });

    it('replaces what is on the device rather than merging into it', async () => {
      const backup = await store.exportAll('user-a');
      await store.saveManifestation(manifestation('m2', 'user-a'));
      await store.importAll('user-a', backup);
      expect((await store.listManifestations('user-a')).map((r) => r.id)).toEqual(['m1']);
    });

    it('leaves nothing behind when everything is deleted', async () => {
      await store.deleteEverything('user-a');
      expect(await store.listManifestations('user-a')).toEqual([]);
      expect(await store.listCheckins('user-a', 'm1')).toEqual([]);
      expect(await store.readSettings('user-a')).toEqual({ soundOn: false });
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

  it('removes its own key once the last record is deleted', async () => {
    // 刪除全部 should leave no trace of the practice in the browser, not an
    // empty shell of it: someone who deletes everything and opens devtools
    // should find nothing of ours there.
    const storage = fakeStorage();
    const store = createLocalStore(storage);
    await store.saveManifestation(manifestation('m1', 'user-a'));
    await store.recordCheckin(checkin('c1', 'user-a', 'm1', '2026-12-01'));
    await store.saveSettings('user-a', { soundOn: true });

    await store.deleteEverything('user-a');

    expect(storage.getItem('clearpath/v1')).toBeNull();
  });
});
