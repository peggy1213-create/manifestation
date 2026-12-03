import { describe, expect, it } from 'vitest';
import type { ManifestationDraft } from '@/core/manifestation';
import { BACKUP_APP, backupFileName, describeBackup, exportBackup, readBackup } from './backup';
import { SCHEMA_VERSION, emptyDocument } from './schema';
import { createStore, type ClearPathStore, type KeyValueStorage } from './store';

function fakeStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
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

/** A store with one 顯化, a board tile, a card draw and three marbles. */
function filledStore(): ClearPathStore {
  const store = createStore(fakeStorage(), { persist: () => undefined });
  const id = store.createManifestation(draft).id;
  store.addMarble({ manifestationId: id, date: '2026-12-01', kind: 'step', note: '走了十分鐘' });
  store.addMarble({ manifestationId: id, date: '2026-12-01', kind: 'rehearsal' });
  store.addMarble({ manifestationId: id, date: '2026-12-03', kind: 'step', stepIndex: 1 });
  store.putBoardItem(id, {
    id: 'tile-1',
    zone: 'process',
    text: '走到巷口',
    colour: 'honey',
    whenWhere: '下班回到家',
    position: { x: 0.25, y: 0.75 },
  });
  store.drawCard(id, '2026-12-03');
  return store;
}

describe('backupFileName', () => {
  it('names the file after the day it was made', () => {
    expect(backupFileName('2026-12-03')).toBe('顯化備份-2026-12-03.json');
  });
});

describe('exportBackup', () => {
  it('writes an envelope a person can read, and we can recognise', () => {
    const text = exportBackup(emptyDocument(), '2026-12-03T10:00:00.000Z');
    const parsed = JSON.parse(text);
    expect(parsed.app).toBe(BACKUP_APP);
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.exportedAt).toBe('2026-12-03T10:00:00.000Z');
    expect(text).toContain('\n  ');
  });
});

describe('export then import', () => {
  it('comes back exactly as it went out', () => {
    const store = filledStore();
    const before = store.snapshot();

    const file = exportBackup(before, '2026-12-03T10:00:00.000Z');
    const result = readBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.document).toEqual(before);

    const fresh = createStore(fakeStorage(), { persist: () => undefined });
    fresh.replaceAll(result.document);
    const id = before.manifestations[0]!.id;
    expect(fresh.listManifestations()).toEqual(before.manifestations);
    expect(fresh.listMarbles(id)).toEqual(store.listMarbles(id));
    expect(fresh.listBoard(id)).toEqual(store.listBoard(id));
    expect(fresh.listDraws(id)).toEqual(store.listDraws(id));
    expect(fresh.preferences()).toEqual(before.preferences);
  });

  it('round-trips through storage, not just memory', () => {
    const storage = fakeStorage();
    const store = createStore(storage, { persist: () => undefined });
    store.replaceAll(readBackupOrThrow(exportBackup(filledStore().snapshot(), 'now')));

    const reopened = createStore(storage, { persist: () => undefined });
    expect(reopened.listManifestations()).toHaveLength(1);
    expect(reopened.listMarbles(reopened.listManifestations()[0]!.id)).toHaveLength(3);
  });

  it('replaces rather than merges, so the preview is the whole truth', () => {
    const store = filledStore();
    const other = createStore(fakeStorage(), { persist: () => undefined });
    other.createManifestation({ ...draft, wish: '每天讀十頁' });

    other.replaceAll(readBackupOrThrow(exportBackup(store.snapshot(), 'now')));
    expect(other.listManifestations().map((record) => record.wish)).toEqual(['每週跑三次']);
  });
});

describe('the preview', () => {
  it('counts what the file holds before anything is replaced', () => {
    const store = filledStore();
    const result = readBackup(exportBackup(store.snapshot(), '2026-12-04T00:00:00.000Z'));
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.preview).toMatchObject({
      manifestations: 1,
      wishes: ['每週跑三次'],
      marbles: 3,
      jars: 1,
      sealedJars: 0,
      boardItems: 1,
      cardDraws: 1,
      firstDate: '2026-12-01',
      lastDate: '2026-12-03',
      exportedAt: '2026-12-04T00:00:00.000Z',
      schemaVersion: SCHEMA_VERSION,
      notes: [],
    });
    // Reading a file changes nothing until the person says so.
    expect(store.listManifestations()).toHaveLength(1);
  });

  it('falls back to the document savedAt when the envelope has no date', () => {
    const document = { ...emptyDocument(), savedAt: '2026-11-01T00:00:00.000Z' };
    expect(describeBackup(document, null).exportedAt).toBe('2026-11-01T00:00:00.000Z');
  });
});

describe('readBackup refusals', () => {
  it('refuses a file that is not JSON', () => {
    const result = readBackup('這不是備份檔');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe('invalidBackup');
    expect(result.error.message).toContain('備份檔');
  });

  it('refuses JSON that is not ours', () => {
    const result = readBackup(JSON.stringify({ hello: 'world' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe('invalidBackup');
  });

  it('refuses a backup from a newer version', () => {
    const file = JSON.stringify({
      app: BACKUP_APP,
      schemaVersion: SCHEMA_VERSION + 1,
      exportedAt: 'now',
      document: { ...emptyDocument(), version: SCHEMA_VERSION + 1 },
    });
    const result = readBackup(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe('tooNew');
  });

  it('accepts a bare document, which is what a hand-edited file often is', () => {
    const result = readBackup(JSON.stringify(filledStore().snapshot()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.preview.manifestations).toBe(1);
  });

  it('migrates an old backup on the way in', () => {
    const file = JSON.stringify({
      manifestations: [
        {
          id: 'm1',
          woop: {
            wish: '每週跑三次',
            outcome: '睡得比較好',
            obstacle: '太累',
            plan: { cue: '下班回到家', action: '換上跑鞋' },
          },
          startDate: '2026-12-01',
          createdAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      checkins: [{ id: 'c1', manifestationId: 'm1', date: '2026-12-02', note: '' }],
      version: 0,
    });
    const result = readBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.document.version).toBe(SCHEMA_VERSION);
    expect(result.preview).toMatchObject({ manifestations: 1, marbles: 1 });
  });

  it('says what it left out rather than dropping it silently', () => {
    const document = emptyDocument() as unknown as Record<string, unknown>;
    document['jars'] = [{ id: 'jar-1', manifestationId: 'gone', marbles: [] }];
    const result = readBackup(JSON.stringify(document));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.preview.notes).toHaveLength(1);
    expect(result.preview.notes[0]).toContain('顯化');
    expect(result.document.jars).toEqual([]);
  });
});

function readBackupOrThrow(text: string) {
  const result = readBackup(text);
  if (!result.ok) throw new Error(`expected a readable backup: ${result.problems.join(', ')}`);
  return result.document;
}
