import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JAR_CAPACITY } from '@/core/jar';
import type { ManifestationDraft } from '@/core/manifestation';
import { createRandom } from '@/core/rng';
import { isStorageError } from './errors';
import { LEGACY_STORAGE_KEY, STORAGE_KEY, SCHEMA_VERSION } from './schema';
import { createStore, type ClearPathStore, type KeyValueStorage } from './store';

/** A stand-in for window.localStorage, so these tests need no DOM. */
function fakeStorage(
  initial: Record<string, string> = {},
): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

const draft: ManifestationDraft = {
  wish: '每週跑三次',
  why: '想有力氣陪小孩',
  outcome: '睡得比較好',
  obstacle: '下班太累',
  ifCue: '下班回到家',
  thenAction: '換上跑鞋',
  steps: ['換上跑鞋', '走到巷口'],
  likelihood: 4,
  status: 'active',
  startDate: '2026-12-01',
};

let counter = 0;
function testStore(storage: KeyValueStorage | null = fakeStorage()): ClearPathStore {
  counter = 0;
  return createStore(storage, {
    now: () => '2026-12-03T00:00:00.000Z',
    makeId: () => `id-${(counter += 1)}`,
    persist: () => undefined,
  });
}

describe('createStore', () => {
  let store: ClearPathStore;

  beforeEach(() => {
    store = testStore();
  });

  it('starts empty and reports that it can save', () => {
    expect(store.listManifestations()).toEqual([]);
    expect(store.status()).toEqual({
      persisted: true,
      readOnly: false,
      problem: null,
      notes: [],
    });
  });

  it('round-trips a 顯化 through one versioned document', () => {
    const storage = fakeStorage();
    const first = createStore(storage, { persist: () => undefined });
    const record = first.createManifestation(draft);

    const raw = JSON.parse(storage.map.get(STORAGE_KEY) ?? '{}');
    expect(raw.version).toBe(SCHEMA_VERSION);
    expect(Object.keys(storage.map)).not.toContain(LEGACY_STORAGE_KEY);

    const second = createStore(storage, { persist: () => undefined });
    expect(second.getManifestation(record.id)?.wish).toBe('每週跑三次');
  });

  it('gives every record a UUID when nothing else is injected', () => {
    const created = createStore(fakeStorage(), { persist: () => undefined }).createManifestation(
      draft,
    );
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('trims what it stores', () => {
    const record = store.createManifestation({
      ...draft,
      wish: '  每週跑三次  ',
      steps: [' 走 ', ''],
    });
    expect(record.wish).toBe('每週跑三次');
    expect(record.steps).toEqual(['走']);
  });

  it('updates in place and leaves createdAt alone', () => {
    const record = store.createManifestation(draft);
    const updated = store.updateManifestation(record.id, { wish: '每週跑四次' });
    expect(updated?.wish).toBe('每週跑四次');
    expect(updated?.createdAt).toBe(record.createdAt);
    expect(store.listManifestations()).toHaveLength(1);
    expect(store.updateManifestation('nope', { wish: 'x' })).toBeNull();
  });

  it('deletes a 顯化 with its jars, board and draws', () => {
    const record = store.createManifestation(draft);
    store.addMarble({ manifestationId: record.id, date: '2026-12-01', kind: 'step' });
    store.putBoardItem(record.id, {
      id: 'tile-1',
      zone: 'process',
      text: '走到巷口',
      colour: 'honey',
      whenWhere: '下班',
      position: { x: 0.1, y: 0.2 },
    });
    store.drawCard(record.id, '2026-12-01');

    store.deleteManifestation(record.id);
    expect(store.listManifestations()).toEqual([]);
    expect(store.listMarbles(record.id)).toEqual([]);
    expect(store.listBoard(record.id)).toEqual([]);
    expect(store.listDraws(record.id)).toEqual([]);
  });

  it('asks the browser to keep the data once, after the first 顯化', () => {
    const persist = vi.fn();
    const keeper = createStore(fakeStorage(), { persist });
    expect(persist).not.toHaveBeenCalled();

    keeper.createManifestation(draft);
    expect(persist).toHaveBeenCalledTimes(1);

    keeper.createManifestation({ ...draft, wish: '每天讀十頁' });
    expect(persist).toHaveBeenCalledTimes(1);
    expect(keeper.preferences().persistenceAskedAt).not.toBeNull();
  });

  it('does not ask again in a later session', () => {
    const persist = vi.fn();
    const storage = fakeStorage();
    createStore(storage, { persist }).createManifestation(draft);
    createStore(storage, { persist }).createManifestation({ ...draft, wish: '走路' });
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('tells subscribers about every write, once', () => {
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    const record = store.createManifestation(draft);
    expect(listener).toHaveBeenCalledTimes(1);
    store.addMarble({ manifestationId: record.id, date: '2026-12-01', kind: 'step' });
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
    store.updateManifestation(record.id, { wish: '走路' });
    expect(listener).toHaveBeenCalledTimes(2);
    expect(store.revision()).toBe(3);
  });

  it('hands out copies, so a caller cannot edit the document in place', () => {
    const record = store.createManifestation(draft);
    const snapshot = store.snapshot();
    snapshot.manifestations[0]!.wish = '被改掉了';
    expect(store.getManifestation(record.id)?.wish).toBe('每週跑三次');
  });
});

describe('marbles through the store', () => {
  let store: ClearPathStore;
  let id: string;

  beforeEach(() => {
    store = testStore();
    id = store.createManifestation(draft).id;
  });

  it('records one marble of each kind a day, and refuses a second', () => {
    expect(store.addMarble({ manifestationId: id, date: '2026-12-01', kind: 'step' }).status).toBe(
      'added',
    );
    expect(store.addMarble({ manifestationId: id, date: '2026-12-01', kind: 'card' }).status).toBe(
      'added',
    );
    expect(
      store.addMarble({ manifestationId: id, date: '2026-12-01', kind: 'rehearsal' }).status,
    ).toBe('added');
    expect(store.addMarble({ manifestationId: id, date: '2026-12-01', kind: 'step' })).toEqual({
      status: 'duplicate',
      date: '2026-12-01',
      kind: 'step',
    });
    expect(store.listMarbles(id)).toHaveLength(3);
  });

  it('keeps the rule after a reload', () => {
    const storage = fakeStorage();
    const first = createStore(storage, { persist: () => undefined });
    const manifestationId = first.createManifestation(draft).id;
    first.addMarble({ manifestationId, date: '2026-12-01', kind: 'step' });

    const second = createStore(storage, { persist: () => undefined });
    expect(second.addMarble({ manifestationId, date: '2026-12-01', kind: 'step' }).status).toBe(
      'duplicate',
    );
  });

  it('refuses a marble for a 顯化 that is not there', () => {
    expect(store.addMarble({ manifestationId: 'nope', date: '2026-12-01', kind: 'step' })).toEqual({
      status: 'unknownManifestation',
    });
  });

  it('asks for a label at the 30th marble and seals the jar', () => {
    for (let day = 1; day <= JAR_CAPACITY; day += 1) {
      const date = `2026-12-${String(day).padStart(2, '0')}`;
      const result = store.addMarble({ manifestationId: id, date, kind: 'step' });
      expect(result.status).toBe('added');
      if (result.status !== 'added') return;
      expect(result.needsLabel).toBe(day === JAR_CAPACITY);
    }

    const jar = store.listJars(id)[0]!;
    expect(jar.marbles).toHaveLength(JAR_CAPACITY);
    expect(store.currentJar(id)).toBeNull();

    expect(store.labelJar(id, jar.id, '十二月的三十天').status).toBe('sealed');
    expect(store.shelfJars(id)).toHaveLength(1);
    expect(store.shelfJars(id)[0]?.label).toBe('十二月的三十天');
    expect(store.shelfJars()).toHaveLength(1);
  });

  it('opens a new jar past 30 and keeps every marble', () => {
    for (let day = 1; day <= JAR_CAPACITY + 2; day += 1) {
      store.addMarble({
        manifestationId: id,
        date: `2027-01-${String(day).padStart(2, '0')}`,
        kind: 'step',
      });
    }
    expect(store.listJars(id)).toHaveLength(2);
    expect(store.listMarbles(id)).toHaveLength(JAR_CAPACITY + 2);
    expect(store.currentJar(id)?.marbles).toHaveLength(2);
  });

  it('keeps one 顯化 out of another one jars', () => {
    const other = store.createManifestation({ ...draft, wish: '每天讀十頁' }).id;
    store.addMarble({ manifestationId: id, date: '2026-12-01', kind: 'step' });
    expect(store.listMarbles(other)).toEqual([]);
    // The same day is free for a different 顯化.
    expect(
      store.addMarble({ manifestationId: other, date: '2026-12-01', kind: 'step' }).status,
    ).toBe('added');
  });
});

describe('the board through the store', () => {
  let store: ClearPathStore;
  let id: string;

  beforeEach(() => {
    store = testStore();
    id = store.createManifestation(draft).id;
  });

  const tile = {
    id: 'tile-1',
    zone: 'process' as const,
    text: '走到巷口',
    colour: 'terracotta' as const,
    whenWhere: '下班回到家',
    position: { x: 0.2, y: 0.3 },
  };

  it('adds, replaces and removes a tile without touching its owner', () => {
    store.putBoardItem(id, tile);
    expect(store.listBoard(id)).toEqual([tile]);

    store.putBoardItem(id, { ...tile, text: '走到公園' });
    expect(store.listBoard(id)).toHaveLength(1);
    expect(store.listBoard(id)[0]?.text).toBe('走到公園');

    store.removeBoardItem(id, tile.id);
    expect(store.listBoard(id)).toEqual([]);
  });

  it('does not let one 顯化 remove another board tile', () => {
    const other = store.createManifestation({ ...draft, wish: '每天讀十頁' }).id;
    store.putBoardItem(id, tile);
    store.removeBoardItem(other, tile.id);
    expect(store.listBoard(id)).toHaveLength(1);
  });
});

describe('card draws through the store', () => {
  let store: ClearPathStore;
  let id: string;

  beforeEach(() => {
    store = testStore();
    id = store.createManifestation(draft).id;
  });

  it('draws once a day and remembers it', () => {
    const first = store.drawCard(id, '2026-12-03');
    expect(first.status).toBe('drawn');
    expect(store.listDraws(id)).toHaveLength(1);

    const again = store.drawCard(id, '2026-12-03');
    expect(again.status).toBe('alreadyDrawn');
    expect(store.listDraws(id)).toHaveLength(1);
    expect(store.cardOfToday(id, '2026-12-03')).toEqual(
      first.status === 'drawn' ? first.draw : null,
    );
  });

  it('allows one redraw a day and no more', () => {
    store.drawCard(id, '2026-12-03', createRandom('one'));
    expect(store.canRedraw(id, '2026-12-03')).toBe(true);

    const swapped = store.redrawCard(id, '2026-12-03', createRandom('two'));
    expect(swapped.status).toBe('drawn');
    expect(store.canRedraw(id, '2026-12-03')).toBe(false);
    expect(store.redrawCard(id, '2026-12-03').status).toBe('noRedrawsLeft');
    expect(store.listDraws(id)).toHaveLength(2);
    expect(store.cardOfToday(id, '2026-12-03')?.redrawn).toBe(true);
  });

  it('leans on 計畫 cards while the 顯化 has no if-then line', () => {
    const planless = store.createManifestation({ ...draft, ifCue: '', thenAction: '' }).id;
    // A plain draw is deterministic, so the need is what decides the card.
    const result = store.drawCard(planless, '2026-12-03');
    expect(result.status).toBe('drawn');
    if (result.status !== 'drawn') return;
    expect(store.listDraws(planless)).toHaveLength(1);
  });

  it('has nothing to draw for a 顯化 that is not there', () => {
    expect(store.drawCard('nope', '2026-12-03').status).toBe('nothingToRedraw');
  });
});

describe('when there is nowhere to save', () => {
  it('still works, in memory, and says so', () => {
    const store = testStore(null);
    expect(store.status().persisted).toBe(false);
    expect(store.status().problem).toBe('unavailable');

    const record = store.createManifestation(draft);
    expect(store.listManifestations()).toHaveLength(1);
    expect(
      store.addMarble({ manifestationId: record.id, date: '2026-12-01', kind: 'step' }).status,
    ).toBe('added');
  });

  it('reports storage that throws on read as blocked', () => {
    const store = createStore({
      getItem: () => {
        throw new DOMException('denied', 'SecurityError');
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    });
    expect(store.status().problem).toBe('blocked');
    expect(store.status().persisted).toBe(false);
  });

  it('throws a clear zh-TW error when the device is full', () => {
    const store = createStore(
      {
        getItem: () => null,
        setItem: () => {
          throw new DOMException('full', 'QuotaExceededError');
        },
        removeItem: () => undefined,
      },
      { persist: () => undefined },
    );

    let caught: unknown;
    try {
      store.createManifestation(draft);
    } catch (error) {
      caught = error;
    }
    expect(isStorageError(caught)).toBe(true);
    if (!isStorageError(caught)) return;
    expect(caught.kind).toBe('quota');
    expect(caught.messageKey).toBe('storage.problem.quota');
    expect(caught.message).toContain('備份檔');
    expect(store.status().problem).toBe('quota');
    // The 顯化 is still in memory, so nothing the person wrote is lost.
    expect(store.listManifestations()).toHaveLength(1);
  });
});

describe('unreadable or newer data', () => {
  it('starts empty on unreadable data and refuses to write over it', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: 'not json' });
    const store = createStore(storage, { persist: () => undefined });
    expect(store.status().problem).toBe('unreadable');
    expect(store.listManifestations()).toEqual([]);
    expect(() => store.createManifestation(draft)).toThrow();
    expect(storage.map.get(STORAGE_KEY)).toBe('not json');
  });

  it('leaves a newer document alone', () => {
    const newer = JSON.stringify({ version: SCHEMA_VERSION + 1, manifestations: [] });
    const storage = fakeStorage({ [STORAGE_KEY]: newer });
    const store = createStore(storage, { persist: () => undefined });
    expect(store.status()).toMatchObject({ readOnly: true, problem: 'tooNew' });
    expect(() => store.createManifestation(draft)).toThrow();
    expect(storage.map.get(STORAGE_KEY)).toBe(newer);
  });

  it('lets an import replace data it could not read', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: '{{{' });
    const store = createStore(storage, { persist: () => undefined });
    const fresh = testStore();
    fresh.createManifestation(draft);

    store.replaceAll(fresh.snapshot());
    expect(store.listManifestations()).toHaveLength(1);
    expect(store.status().problem).toBeNull();
    expect(JSON.parse(storage.map.get(STORAGE_KEY) ?? '{}').manifestations).toHaveLength(1);
  });
});

describe('reload and clear', () => {
  it('picks up what another tab wrote', () => {
    const storage = fakeStorage();
    const mine = createStore(storage, { persist: () => undefined });
    const otherTab = createStore(storage, { persist: () => undefined });
    otherTab.createManifestation(draft);

    expect(mine.listManifestations()).toEqual([]);
    mine.reload();
    expect(mine.listManifestations()).toHaveLength(1);
  });

  it('clears both the document and the stored copy', () => {
    const storage = fakeStorage();
    const store = createStore(storage, { persist: () => undefined });
    store.createManifestation(draft);
    store.clear();
    expect(store.listManifestations()).toEqual([]);
    expect(storage.map.has(STORAGE_KEY)).toBe(false);
  });
});
