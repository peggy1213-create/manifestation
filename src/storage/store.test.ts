import { beforeEach, describe, expect, it } from 'vitest';
import { createLocalStore } from './local';
import { createMemoryStorage, createMemoryStore } from './memory';
import {
  defaultPreferences,
  type ClearPathStore,
  type Jar,
  type KeyValueStorage,
  type Manifestation,
  type Marble,
} from './types';
import type { MarbleKind } from '@/core/marbles';

/** A stand-in for window.localStorage, so these tests need no DOM. */
const fakeStorage = (): KeyValueStorage => createMemoryStorage();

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
    steps: ['換上跑鞋', '走到巷口'],
    startDate: '2026-12-01',
    createdAt: `2026-12-01T0${id.length}:00:00.000Z`,
  };
}

function marble(
  id: string,
  userId: string,
  manifestationId: string,
  date: string,
  kind: MarbleKind = 'promise',
  jar = 1,
): Marble {
  return {
    id,
    userId,
    manifestationId,
    jar,
    kind,
    date,
    note: '走了十分鐘',
    steps: [],
    createdAt: `${date}T08:00:00.000Z`,
  };
}

function jar(id: string, userId: string, manifestationId: string, index: number): Jar {
  return { id, userId, manifestationId, index, label: '第一個夏天', sealedOn: '2026-12-05' };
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
    const edited: Manifestation = {
      ...manifestation('m1', 'user-a'),
      woop: { ...manifestation('m1', 'user-a').woop, wish: '每週跑四次' },
    };
    await store.saveManifestation(edited);
    const all = await store.listManifestations('user-a');
    expect(all).toHaveLength(1);
    expect(all[0]?.woop.wish).toBe('每週跑四次');
  });

  it('returns marbles oldest first', async () => {
    await store.addMarbles([marble('b2', 'user-a', 'm1', '2026-12-03')]);
    await store.addMarbles([marble('b1', 'user-a', 'm1', '2026-12-01')]);
    expect((await store.listMarbles('user-a', 'm1')).map((m) => m.date)).toEqual([
      '2026-12-01',
      '2026-12-03',
    ]);
  });

  it('drops a whole handful of marbles at once', async () => {
    await store.addMarbles([
      marble('b1', 'user-a', 'm1', '2026-12-01', 'practice'),
      marble('b2', 'user-a', 'm1', '2026-12-01', 'promise'),
    ]);
    expect(await store.listMarbles('user-a', 'm1')).toHaveLength(2);
  });

  it('keeps marbles of another 顯化 out of the jar', async () => {
    await store.addMarbles([marble('b1', 'user-a', 'm1', '2026-12-01')]);
    await store.addMarbles([marble('b2', 'user-a', 'm2', '2026-12-01')]);
    expect(await store.listMarbles('user-a', 'm1')).toHaveLength(1);
  });

  it('never loses a marble to a repeated drop', async () => {
    const one = marble('b1', 'user-a', 'm1', '2026-12-01');
    await store.addMarbles([one]);
    await store.addMarbles([one]);
    expect(await store.listMarbles('user-a', 'm1')).toHaveLength(1);
  });

  it('keeps marbles from a sealed jar in the list, under their own jar number', async () => {
    await store.addMarbles([
      marble('b1', 'user-a', 'm1', '2026-12-01', 'promise', 1),
      marble('b2', 'user-a', 'm1', '2026-12-06', 'promise', 2),
    ]);
    await store.sealJar(jar('j1', 'user-a', 'm1', 1));
    const all = await store.listMarbles('user-a', 'm1');
    expect(all.map((m) => m.jar)).toEqual([1, 2]);
    expect((await store.listJars('user-a', 'm1')).map((j) => j.index)).toEqual([1]);
  });

  it('lists every sealed jar on the shelf when no 顯化 is named', async () => {
    await store.sealJar(jar('j1', 'user-a', 'm1', 1));
    await store.sealJar(jar('j2', 'user-a', 'm2', 1));
    expect(await store.listJars('user-a')).toHaveLength(2);
    expect(await store.listJars('user-a', 'm1')).toHaveLength(1);
  });

  it('starts everyone off with the clink on and no backup behind them', async () => {
    expect(await store.getPreferences('user-a')).toEqual(defaultPreferences('user-a'));
  });

  it('remembers settings', async () => {
    await store.savePreferences({
      userId: 'user-a',
      sound: false,
      backupCardSeenOn: '2026-12-01',
      lastBackupOn: '2026-12-02',
    });
    const saved = await store.getPreferences('user-a');
    expect(saved.sound).toBe(false);
    expect(saved.lastBackupOn).toBe('2026-12-02');
  });

  it('deletes a 顯化 with its marbles and its jars', async () => {
    await store.saveManifestation(manifestation('m1', 'user-a'));
    await store.addMarbles([marble('b1', 'user-a', 'm1', '2026-12-01')]);
    await store.sealJar(jar('j1', 'user-a', 'm1', 1));
    await store.deleteManifestation('user-a', 'm1');
    expect(await store.getManifestation('user-a', 'm1')).toBeNull();
    expect(await store.listMarbles('user-a', 'm1')).toEqual([]);
    expect(await store.listJars('user-a', 'm1')).toEqual([]);
  });

  describe('a backup file', () => {
    beforeEach(async () => {
      await store.saveManifestation(manifestation('m1', 'user-a'));
      await store.addMarbles([marble('b1', 'user-a', 'm1', '2026-12-01')]);
      await store.sealJar(jar('j1', 'user-a', 'm1', 1));
    });

    it('carries this person and nobody else', async () => {
      await store.saveManifestation(manifestation('m9', 'user-b'));
      const backup = await store.exportAll('user-a');
      expect(backup.app).toBe('clearpath');
      expect(backup.manifestations.map((m) => m.id)).toEqual(['m1']);
      expect(backup.marbles).toHaveLength(1);
      expect(backup.jars).toHaveLength(1);
    });

    it('comes back whole', async () => {
      const backup = await store.exportAll('user-a');
      const empty = create();
      await empty.importAll('user-a', backup);
      expect(await empty.getManifestation('user-a', 'm1')).not.toBeNull();
      expect(await empty.listMarbles('user-a', 'm1')).toHaveLength(1);
      expect(await empty.listJars('user-a', 'm1')).toHaveLength(1);
    });

    it('belongs to whoever restores it, whatever the file says', async () => {
      const backup = await store.exportAll('user-a');
      const empty = create();
      await empty.importAll('user-b', backup);
      expect(await empty.getManifestation('user-b', 'm1')).not.toBeNull();
      expect(await empty.getManifestation('user-a', 'm1')).toBeNull();
    });

    it('replaces this person and leaves everyone else where they were', async () => {
      await store.saveManifestation(manifestation('m9', 'user-b'));
      await store.importAll('user-a', {
        app: 'clearpath',
        version: 1,
        savedAt: '2026-12-06T00:00:00.000Z',
        manifestations: [manifestation('m4', 'user-a')],
        marbles: [],
        jars: [],
        preferences: null,
      });
      expect((await store.listManifestations('user-a')).map((m) => m.id)).toEqual(['m4']);
      expect(await store.getManifestation('user-b', 'm9')).not.toBeNull();
    });
  });

  describe('user B cannot reach user A data', () => {
    beforeEach(async () => {
      await store.saveManifestation(manifestation('m1', 'user-a'));
      await store.addMarbles([marble('b1', 'user-a', 'm1', '2026-12-01')]);
      await store.sealJar(jar('j1', 'user-a', 'm1', 1));
      await store.savePreferences({
        userId: 'user-a',
        sound: false,
        backupCardSeenOn: '2026-12-01',
        lastBackupOn: '2026-12-01',
      });
    });

    it('cannot read it by id', async () => {
      expect(await store.getManifestation('user-b', 'm1')).toBeNull();
    });

    it('cannot list it', async () => {
      expect(await store.listManifestations('user-b')).toEqual([]);
    });

    it('cannot count its marbles', async () => {
      expect(await store.listMarbles('user-b', 'm1')).toEqual([]);
    });

    it('cannot see its jars on the shelf', async () => {
      expect(await store.listJars('user-b')).toEqual([]);
    });

    it('cannot read its settings', async () => {
      expect(await store.getPreferences('user-b')).toEqual(defaultPreferences('user-b'));
    });

    it('cannot export it', async () => {
      const backup = await store.exportAll('user-b');
      expect(backup.manifestations).toEqual([]);
      expect(backup.marbles).toEqual([]);
      expect(backup.jars).toEqual([]);
      expect(backup.preferences).toBeNull();
    });

    it('cannot delete it', async () => {
      await store.deleteManifestation('user-b', 'm1');
      expect(await store.getManifestation('user-a', 'm1')).not.toBeNull();
      expect(await store.listMarbles('user-a', 'm1')).toHaveLength(1);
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
    expect(await store.listMarbles('user-a', 'm1')).toEqual([]);
    expect(await store.listJars('user-a')).toEqual([]);
  });

  it('persists across store instances built on the same storage', async () => {
    const storage = fakeStorage();
    await createLocalStore(storage).saveManifestation(manifestation('m1', 'user-a'));
    expect(await createLocalStore(storage).getManifestation('user-a', 'm1')).not.toBeNull();
  });

  it('keeps marbles across a reload', async () => {
    const storage = fakeStorage();
    await createLocalStore(storage).addMarbles([
      marble('b1', 'user-a', 'm1', '2026-12-01', 'practice'),
      marble('b2', 'user-a', 'm1', '2026-12-01', 'promise'),
    ]);
    const reloaded = await createLocalStore(storage).listMarbles('user-a', 'm1');
    expect(reloaded.map((m) => m.kind)).toEqual(['practice', 'promise']);
  });
});
