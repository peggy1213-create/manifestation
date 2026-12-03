import type { BoardItem } from '@/core/board';
import type { CardDraw } from '@/core/cards';
import type { Jar } from '@/core/jar';
import type { Manifestation } from '@/core/manifestation';

/**
 * Everything the app knows about one person, as one JSON document in
 * localStorage. One document rather than a key per entity: a 顯化 and its
 * marbles are written together, so they can never half-save, and one read
 * gives the whole app its state.
 */
export const STORAGE_KEY = 'clearpath.v1';

/** The key the first dev build wrote. Read once, migrated, then left alone. */
export const LEGACY_STORAGE_KEY = 'clearpath/v1';

export const SCHEMA_VERSION = 1;

/** Core types stay pure; storage is where a record learns which 顯化 it belongs to. */
export interface StoredJar extends Jar {
  manifestationId: string;
}

export interface StoredBoardItem extends BoardItem {
  manifestationId: string;
}

export interface StoredCardDraw extends CardDraw {
  manifestationId: string;
}

export interface Preferences {
  /**
   * When the 加入主畫面 guide was shown. Set once, so a reader who has seen it
   * is never nudged again.
   */
  homeScreenGuideSeenAt: string | null;
  /** Whether navigator.storage.persist() has already been asked for. */
  persistenceAskedAt: string | null;
}

export interface ClearPathDocument {
  version: number;
  manifestations: Manifestation[];
  jars: StoredJar[];
  board: StoredBoardItem[];
  draws: StoredCardDraw[];
  preferences: Preferences;
  /** ISO timestamp of the last write, shown in the backup preview. */
  savedAt: string | null;
}

export function emptyDocument(): ClearPathDocument {
  return {
    version: SCHEMA_VERSION,
    manifestations: [],
    jars: [],
    board: [],
    draws: [],
    preferences: { homeScreenGuideSeenAt: null, persistenceAskedAt: null },
    savedAt: null,
  };
}

/** A deep copy, so a caller cannot reach into the store's own state. */
export function cloneDocument(document: ClearPathDocument): ClearPathDocument {
  return JSON.parse(JSON.stringify(document)) as ClearPathDocument;
}
