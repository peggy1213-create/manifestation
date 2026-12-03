import { describe, expect, it } from 'vitest';
import { JAR_CAPACITY } from '@/core/jar';
import { documentVersion, migrateDocument, migrations } from './migrations';
import { LEGACY_STORAGE_KEY, SCHEMA_VERSION, STORAGE_KEY, emptyDocument } from './schema';
import { createStore, type KeyValueStorage } from './store';

/** What the first dev build wrote: a WOOP in a nested object, plus 記下今天. */
const legacy = {
  manifestations: [
    {
      id: 'm1',
      userId: 'user-a',
      woop: {
        wish: '每週跑三次',
        outcome: '睡得比較好',
        obstacle: '下班太累',
        plan: { cue: '下班回到家', action: '換上跑鞋' },
      },
      startDate: '2026-12-01',
      createdAt: '2026-12-01T01:00:00.000Z',
    },
  ],
  checkins: [
    { id: 'c2', userId: 'user-a', manifestationId: 'm1', date: '2026-12-03', note: '走了十分鐘' },
    { id: 'c1', userId: 'user-a', manifestationId: 'm1', date: '2026-12-01', note: '' },
  ],
};

describe('documentVersion', () => {
  it('reads the version, and calls anything unversioned the first build', () => {
    expect(documentVersion({ version: 1 })).toBe(1);
    expect(documentVersion(legacy)).toBe(0);
    expect(documentVersion(null)).toBe(0);
  });
});

describe('migrations', () => {
  it('has a step from every version below the current one', () => {
    for (let version = 0; version < SCHEMA_VERSION; version += 1) {
      expect(migrations[version]).toBeTypeOf('function');
    }
  });
});

describe('migrateDocument', () => {
  it('leaves a current document as it is', () => {
    const document = emptyDocument();
    const result = migrateDocument(document);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.from).toBe(SCHEMA_VERSION);
    expect(result.document).toEqual(document);
  });

  it('flattens the old WOOP into one 顯化', () => {
    const result = migrateDocument(legacy);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;

    expect(result.from).toBe(0);
    expect(result.document.version).toBe(SCHEMA_VERSION);
    const record = result.document.manifestations[0]!;
    expect(record).toMatchObject({
      id: 'm1',
      wish: '每週跑三次',
      outcome: '睡得比較好',
      obstacle: '下班太累',
      ifCue: '下班回到家',
      thenAction: '換上跑鞋',
      status: 'active',
      startDate: '2026-12-01',
      createdAt: '2026-12-01T01:00:00.000Z',
    });
    // The old shape had no 為什麼 and no 小行動 of its own.
    expect(record.why).toBe('');
    expect(record.steps).toEqual(['換上跑鞋']);
    expect(record.likelihood).toBe(3);
    // No userId survives: this build has no sign-in.
    expect(record).not.toHaveProperty('userId');
  });

  it('turns every 記下今天 into a step marble, oldest day first', () => {
    const result = migrateDocument(legacy);
    if (result.status !== 'ok') throw new Error('expected a migration');

    const jars = result.document.jars;
    expect(jars).toHaveLength(1);
    expect(jars[0]?.manifestationId).toBe('m1');
    expect(jars[0]?.sealedAt).toBeNull();
    expect(jars[0]?.marbles.map((marble) => [marble.date, marble.kind, marble.note])).toEqual([
      ['2026-12-01', 'step', ''],
      ['2026-12-03', 'step', '走了十分鐘'],
    ]);
  });

  it('keeps the one-a-day rule while migrating', () => {
    const twice = {
      ...legacy,
      checkins: [
        ...legacy.checkins,
        { id: 'c3', manifestationId: 'm1', date: '2026-12-01', note: '又寫了一次' },
      ],
    };
    const result = migrateDocument(twice);
    if (result.status !== 'ok') throw new Error('expected a migration');
    expect(result.document.jars[0]?.marbles).toHaveLength(2);
  });

  it('opens a second jar when an old path had more than 30 days in it', () => {
    const many = {
      ...legacy,
      checkins: Array.from({ length: JAR_CAPACITY + 3 }, (_, index) => ({
        id: `c${index}`,
        manifestationId: 'm1',
        date: `2026-12-${String((index % 31) + 1).padStart(2, '0')}`,
        note: '',
      })).filter((checkin, index, all) => all.findIndex((c) => c.date === checkin.date) === index),
    };
    const result = migrateDocument(many);
    if (result.status !== 'ok') throw new Error('expected a migration');
    expect(result.document.jars.length).toBeGreaterThan(1);
    expect(result.document.jars[0]?.marbles).toHaveLength(JAR_CAPACITY);
  });

  it('drops a 記下今天 that belongs to no 顯化, and says so', () => {
    const orphan = {
      ...legacy,
      checkins: [{ id: 'c9', manifestationId: 'gone', date: '2026-12-02', note: '' }],
    };
    const result = migrateDocument(orphan);
    if (result.status !== 'ok') throw new Error('expected a migration');
    expect(result.document.jars).toEqual([]);
  });

  it('leaves out a 顯化 with no readable start date', () => {
    const broken = { manifestations: [{ id: 'm1', startDate: '2026-02-30' }], checkins: [] };
    const result = migrateDocument(broken);
    if (result.status !== 'ok') throw new Error('expected a migration');
    expect(result.document.manifestations).toEqual([]);
  });

  it('refuses a document from a newer version rather than guessing', () => {
    expect(migrateDocument({ version: SCHEMA_VERSION + 1 })).toEqual({
      status: 'tooNew',
      version: SCHEMA_VERSION + 1,
    });
  });

  it('calls anything that is not an object unreadable', () => {
    expect(migrateDocument('nope').status).toBe('unreadable');
    expect(migrateDocument(null).status).toBe('unreadable');
    expect(migrateDocument([1, 2]).status).toBe('unreadable');
  });
});

describe('reading the old key', () => {
  function fakeStorage(initial: Record<string, string>): KeyValueStorage {
    const map = new Map(Object.entries(initial));
    return {
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => void map.set(key, value),
      removeItem: (key) => void map.delete(key),
    };
  }

  it('migrates data left under clearpath/v1 and writes it to the new key', () => {
    const storage = fakeStorage({ [LEGACY_STORAGE_KEY]: JSON.stringify(legacy) });
    const store = createStore(storage, { persist: () => undefined });

    expect(store.listManifestations()).toHaveLength(1);
    expect(store.listMarbles('m1')).toHaveLength(2);
    expect(store.status().problem).toBeNull();

    // Reading changes nothing; the first write moves it to the new key.
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    store.addMarble({ manifestationId: 'm1', date: '2026-12-04', kind: 'rehearsal' });
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}').version).toBe(SCHEMA_VERSION);
  });

  it('prefers the current key when both are there', () => {
    const storage = fakeStorage({
      [LEGACY_STORAGE_KEY]: JSON.stringify(legacy),
      [STORAGE_KEY]: JSON.stringify(emptyDocument()),
    });
    expect(createStore(storage, { persist: () => undefined }).listManifestations()).toEqual([]);
  });
});
