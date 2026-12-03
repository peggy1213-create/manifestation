import type { BoardItem } from '@/core/board';
import {
  cardOfToday as cardOfTodayIn,
  canRedraw as canRedrawToday,
  drawToday,
  redrawToday,
  type CardDraw,
  type DrawResult,
} from '@/core/cards';
import type { IsoDate } from '@/core/date';
import { allMarbles, needsLabel, openJar, placeMarble, sealJar, shelf, type Jar } from '@/core/jar';
import {
  normaliseManifestation,
  hasIfThen,
  type Manifestation,
  type ManifestationDraft,
} from '@/core/manifestation';
import { daysSinceStepMarble, makeMarble, type Marble, type MarbleInput } from '@/core/marble';
import type { Random } from '@/core/rng';
import { StorageError, isQuotaError, type StorageProblemKind } from './errors';
import { newId } from './ids';
import { migrateDocument } from './migrations';
import {
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  cloneDocument,
  emptyDocument,
  type ClearPathDocument,
  type Preferences,
  type StoredBoardItem,
  type StoredCardDraw,
  type StoredJar,
} from './schema';
import { requestPersistence } from './persist';

/** The slice of the Web Storage API this store needs. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StoreStatus {
  /** False when there is nowhere to save: the app still works, in memory only. */
  persisted: boolean;
  /** True when the stored document is newer than this build understands. */
  readOnly: boolean;
  problem: StorageProblemKind | null;
  /** Anything the last read had to leave out, for an honest message. */
  notes: string[];
}

export interface AddMarbleOptions extends MarbleInput {
  manifestationId: string;
}

export type AddMarbleResult =
  | { status: 'added'; marble: Marble; jarId: string; needsLabel: boolean }
  | { status: 'duplicate'; date: IsoDate; kind: Marble['kind'] }
  | { status: 'unknownManifestation' };

export interface StoreOptions {
  /** Injected in tests, so timestamps and ids are not a moving target. */
  now?: () => string;
  makeId?: () => string;
  /** Called after the first 顯化 is saved. Defaults to navigator.storage.persist(). */
  persist?: () => void;
}

/**
 * The whole app's state, read once and written through to localStorage.
 *
 * Reads come from the in-memory document, so a component never parses JSON.
 * Writes save the document and tell subscribers. There is no userId here:
 * this build has no server and no sign-in, so the document *is* one person's
 * data. The day there is a Worker, these functions become the repo layer and
 * grow a userId (CLAUDE.md, "Conventions").
 */
export interface ClearPathStore {
  status(): StoreStatus;
  snapshot(): ClearPathDocument;
  /** Bumped on every change, so React can subscribe without deep comparison. */
  revision(): number;
  subscribe(listener: () => void): () => void;
  /** Re-reads storage, e.g. after another tab wrote to it. */
  reload(): void;

  listManifestations(): Manifestation[];
  getManifestation(id: string): Manifestation | null;
  createManifestation(draft: ManifestationDraft): Manifestation;
  updateManifestation(id: string, patch: Partial<ManifestationDraft>): Manifestation | null;
  deleteManifestation(id: string): void;

  listJars(manifestationId: string): Jar[];
  currentJar(manifestationId: string): Jar | null;
  shelfJars(manifestationId?: string): StoredJar[];
  listMarbles(manifestationId: string): Marble[];
  addMarble(options: AddMarbleOptions): AddMarbleResult;
  labelJar(manifestationId: string, jarId: string, label: string): ReturnType<typeof sealJar>;

  listBoard(manifestationId: string): BoardItem[];
  putBoardItem(manifestationId: string, item: BoardItem): BoardItem;
  removeBoardItem(manifestationId: string, itemId: string): void;

  listDraws(manifestationId: string): CardDraw[];
  cardOfToday(manifestationId: string, today: IsoDate): CardDraw | null;
  canRedraw(manifestationId: string, today: IsoDate): boolean;
  drawCard(manifestationId: string, today: IsoDate, random?: Random): DrawResult;
  redrawCard(manifestationId: string, today: IsoDate, random?: Random): DrawResult;

  preferences(): Preferences;
  markHomeScreenGuideSeen(): void;

  /** Replaces everything, for an import. The caller has already previewed it. */
  replaceAll(document: ClearPathDocument): void;
  clear(): void;
}

export function createStore(
  storage: KeyValueStorage | null,
  options: StoreOptions = {},
): ClearPathStore {
  const now = options.now ?? (() => new Date().toISOString());
  const makeId = options.makeId ?? newId;
  const askToPersist = options.persist ?? requestPersistence;

  let document = emptyDocument();
  let status: StoreStatus = {
    persisted: storage !== null,
    readOnly: false,
    problem: storage === null ? 'unavailable' : null,
    notes: [],
  };
  const listeners = new Set<() => void>();
  let revision = 0;

  function announce(): void {
    revision += 1;
    for (const listener of [...listeners]) listener();
  }

  function load(): void {
    if (!storage) {
      status = { persisted: false, readOnly: false, problem: 'unavailable', notes: [] };
      document = emptyDocument();
      return;
    }

    let raw: string | null = null;
    try {
      raw = storage.getItem(STORAGE_KEY) ?? storage.getItem(LEGACY_STORAGE_KEY);
    } catch (error) {
      // Safari in a blocked third-party context throws on access itself.
      status = { persisted: false, readOnly: false, problem: 'blocked', notes: [String(error)] };
      document = emptyDocument();
      return;
    }

    if (raw === null) {
      document = emptyDocument();
      status = { persisted: true, readOnly: false, problem: null, notes: [] };
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Corrupt or hand-edited: start empty, and do not write over it.
      document = emptyDocument();
      status = { persisted: true, readOnly: true, problem: 'unreadable', notes: [] };
      return;
    }

    const result = migrateDocument(parsed);
    if (result.status === 'tooNew') {
      document = emptyDocument();
      status = { persisted: true, readOnly: true, problem: 'tooNew', notes: [] };
      return;
    }
    if (result.status === 'unreadable') {
      document = emptyDocument();
      status = { persisted: true, readOnly: true, problem: 'unreadable', notes: result.problems };
      return;
    }

    document = result.document;
    status = { persisted: true, readOnly: false, problem: null, notes: result.problems };
    // A document that arrived from an older shape is written back in the new
    // one on the next save, not now: reading must never change what is stored.
  }

  function save(): void {
    document.savedAt = now();
    if (!storage) {
      announce();
      return;
    }
    if (status.readOnly) throw new StorageError(status.problem ?? 'tooNew');

    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(document));
    } catch (error) {
      if (isQuotaError(error)) {
        status = { ...status, problem: 'quota' };
        announce();
        throw new StorageError('quota', error);
      }
      status = { ...status, persisted: false, problem: 'blocked', notes: [String(error)] };
      announce();
      return;
    }

    if (status.problem === 'quota') status = { ...status, problem: null };
    announce();
  }

  function manifestation(id: string): Manifestation | undefined {
    return document.manifestations.find((record) => record.id === id);
  }

  function jarsOf(manifestationId: string): StoredJar[] {
    return document.jars.filter((jar) => jar.manifestationId === manifestationId);
  }

  type Drawer = (options: {
    today: IsoDate;
    history: readonly CardDraw[];
    need: { hasIfThen: boolean; daysSinceStepMarble: number | null };
    random?: Random;
  }) => DrawResult;

  function recordDraw(
    manifestationId: string,
    today: IsoDate,
    drawer: Drawer,
    random?: Random,
  ): DrawResult {
    const record = manifestation(manifestationId);
    if (!record) return { status: 'nothingToRedraw' };

    const result = drawer({
      today,
      history: drawsOf(manifestationId),
      need: {
        hasIfThen: hasIfThen(record),
        daysSinceStepMarble: daysSinceStepMarble(
          allMarbles(jarsOf(manifestationId)),
          record.startDate,
          today,
        ),
      },
      random,
    });

    if (result.status === 'drawn') {
      const stored: StoredCardDraw = { ...result.draw, manifestationId };
      document.draws.push(stored);
      save();
    }
    return result;
  }

  function drawsOf(manifestationId: string): CardDraw[] {
    return document.draws
      .filter((draw) => draw.manifestationId === manifestationId)
      .map((draw) => ({ date: draw.date, cardId: draw.cardId, redrawn: draw.redrawn }));
  }

  load();

  return {
    status: () => ({ ...status, notes: [...status.notes] }),
    snapshot: () => cloneDocument(document),
    revision: () => revision,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    reload() {
      load();
      announce();
    },

    listManifestations() {
      return [...document.manifestations].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    getManifestation(id) {
      return manifestation(id) ?? null;
    },
    createManifestation(draft) {
      const timestamp = now();
      const record: Manifestation = {
        ...normaliseManifestation(draft),
        id: makeId(),
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      const first = document.manifestations.length === 0;
      document.manifestations.push(record);
      // Ask the browser to keep this data only once something is worth keeping.
      if (first && document.preferences.persistenceAskedAt === null) {
        document.preferences.persistenceAskedAt = timestamp;
        askToPersist();
      }
      save();
      return record;
    },
    updateManifestation(id, patch) {
      const record = manifestation(id);
      if (!record) return null;
      Object.assign(record, normaliseManifestation({ ...record, ...patch }), {
        id: record.id,
        createdAt: record.createdAt,
        updatedAt: now(),
      });
      save();
      return record;
    },
    deleteManifestation(id) {
      if (!manifestation(id)) return;
      document.manifestations = document.manifestations.filter((record) => record.id !== id);
      document.jars = document.jars.filter((jar) => jar.manifestationId !== id);
      document.board = document.board.filter((item) => item.manifestationId !== id);
      document.draws = document.draws.filter((draw) => draw.manifestationId !== id);
      save();
    },

    listJars(manifestationId) {
      return jarsOf(manifestationId).map((jar) => ({ ...jar }));
    },
    currentJar(manifestationId) {
      return openJar(jarsOf(manifestationId));
    },
    shelfJars(manifestationId) {
      const jars = manifestationId ? jarsOf(manifestationId) : document.jars;
      return shelf(jars) as StoredJar[];
    },
    listMarbles(manifestationId) {
      return allMarbles(jarsOf(manifestationId));
    },
    addMarble({ manifestationId, ...input }) {
      if (!manifestation(manifestationId)) return { status: 'unknownManifestation' };

      const marble = makeMarble(makeId(), input);
      const result = placeMarble(jarsOf(manifestationId), marble, makeId());
      if (result.status === 'duplicate') return result;

      const updated: StoredJar[] = result.jars.map((jar) => ({ ...jar, manifestationId }));
      document.jars = [
        ...document.jars.filter((jar) => jar.manifestationId !== manifestationId),
        ...updated,
      ];
      save();

      const landedIn = updated.find((jar) => jar.id === result.jarId);
      return {
        status: 'added',
        marble,
        jarId: result.jarId,
        needsLabel: landedIn ? needsLabel(landedIn) : false,
      };
    },
    labelJar(manifestationId, jarId, label) {
      const result = sealJar(jarsOf(manifestationId), jarId, label, now());
      if (result.status !== 'sealed') return result;
      document.jars = [
        ...document.jars.filter((jar) => jar.manifestationId !== manifestationId),
        ...result.jars.map((jar) => ({ ...jar, manifestationId })),
      ];
      save();
      return result;
    },

    listBoard(manifestationId) {
      return document.board
        .filter((item) => item.manifestationId === manifestationId)
        .map((item) => ({
          id: item.id,
          zone: item.zone,
          text: item.text,
          colour: item.colour,
          whenWhere: item.whenWhere,
          position: { ...item.position },
        }));
    },
    putBoardItem(manifestationId, item) {
      const stored: StoredBoardItem = { ...item, manifestationId };
      const index = document.board.findIndex(
        (existing) => existing.id === item.id && existing.manifestationId === manifestationId,
      );
      if (index >= 0) document.board[index] = stored;
      else document.board.push(stored);
      save();
      return item;
    },
    removeBoardItem(manifestationId, itemId) {
      const before = document.board.length;
      document.board = document.board.filter(
        (item) => !(item.id === itemId && item.manifestationId === manifestationId),
      );
      if (document.board.length !== before) save();
    },

    listDraws: drawsOf,
    cardOfToday(manifestationId, today) {
      return cardOfTodayIn(drawsOf(manifestationId), today);
    },
    canRedraw(manifestationId, today) {
      return canRedrawToday(drawsOf(manifestationId), today);
    },
    drawCard(manifestationId, today, random) {
      return recordDraw(manifestationId, today, drawToday, random);
    },
    redrawCard(manifestationId, today, random) {
      return recordDraw(manifestationId, today, redrawToday, random);
    },

    preferences() {
      return { ...document.preferences };
    },
    markHomeScreenGuideSeen() {
      if (document.preferences.homeScreenGuideSeenAt !== null) return;
      document.preferences.homeScreenGuideSeenAt = now();
      save();
    },

    replaceAll(incoming) {
      document = cloneDocument(incoming);
      // An import is the one write allowed to follow an unreadable read: the
      // person chose to replace what was there.
      if (status.problem === 'unreadable') {
        status = { ...status, readOnly: false, problem: null, notes: [] };
      }
      save();
    },
    clear() {
      document = emptyDocument();
      if (storage && !status.readOnly) {
        try {
          storage.removeItem(STORAGE_KEY);
          storage.removeItem(LEGACY_STORAGE_KEY);
        } catch {
          // Nothing to do: the document is already empty in memory.
        }
      }
      announce();
    },
  };
}

/** `window.localStorage`, or null when there is none (server render, blocked). */
export function browserStorage(): KeyValueStorage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    // Touch it: Safari with site data blocked throws here, not above.
    const probe = '__clearpath_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The store the app uses: browser storage where there is any, memory where not. */
export function openStore(options?: StoreOptions): ClearPathStore {
  return createStore(browserStorage(), options);
}
