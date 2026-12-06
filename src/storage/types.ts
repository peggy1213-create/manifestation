import type { IsoDate } from '@/core/date';
import type { MarbleKind } from '@/core/marbles';
import type { Woop } from '@/core/woop';

export interface Manifestation {
  id: string;
  /** Scopes every read and write. No store function reads across users. */
  userId: string;
  woop: Woop;
  /**
   * 小行動 — the repeatable steps, which the ritual offers as optional chips.
   * Empty is fine: the if-then plan's own action stands in for them.
   */
  steps: readonly string[];
  /** Day 1 of the 66-day path. */
  startDate: IsoDate;
  createdAt: string;
}

/**
 * 一顆彈珠 — one kept promise, and one footprint on the path.
 *
 * Marbles only go in. There is no update and no delete in this contract, which
 * is the product rule written as a type: nothing ever comes out of the jar.
 */
export interface Marble {
  id: string;
  userId: string;
  manifestationId: string;
  /** Which jar it sits in. 1 is the first; sealed jars keep their own. */
  jar: number;
  kind: MarbleKind;
  date: IsoDate;
  /** Private by default: note text stays in the browser in the MVP. */
  note: string;
  /** The 小行動 the person marked off, if any. */
  steps: readonly string[];
  createdAt: string;
}

/** A jar with its lid on, standing on 罐子架. */
export interface Jar {
  id: string;
  userId: string;
  manifestationId: string;
  /** Matches the `jar` on the marbles inside it. */
  index: number;
  /** What the person called it. May be empty; the shelf then says 第 n 罐. */
  label: string;
  sealedOn: IsoDate;
}

/** Per-person settings and the little the app remembers about itself. */
export interface Preferences {
  userId: string;
  /** The clink when a marble lands. On unless it has been turned off. */
  sound: boolean;
  /** The day the one-time backup card was shown. */
  backupCardSeenOn: IsoDate | null;
  /** The day a backup file was last written. */
  lastBackupOn: IsoDate | null;
}

export const defaultPreferences = (userId: string): Preferences => ({
  userId,
  sound: true,
  backupCardSeenOn: null,
  lastBackupOn: null,
});

/**
 * Every function takes a userId and scopes by it, so the same contract holds
 * when this moves behind a Worker and D1 (CLAUDE.md, "Conventions").
 */
export interface ClearPathStore {
  listManifestations(userId: string): Promise<Manifestation[]>;
  getManifestation(userId: string, id: string): Promise<Manifestation | null>;
  saveManifestation(record: Manifestation): Promise<void>;
  deleteManifestation(userId: string, id: string): Promise<void>;
  /** Every marble of one 顯化, oldest first, open jar and sealed jars alike. */
  listMarbles(userId: string, manifestationId: string): Promise<Marble[]>;
  /** Adds marbles. There is deliberately no way to take one out. */
  addMarbles(records: readonly Marble[]): Promise<void>;
  listJars(userId: string, manifestationId?: string): Promise<Jar[]>;
  sealJar(record: Jar): Promise<void>;
  getPreferences(userId: string): Promise<Preferences>;
  savePreferences(record: Preferences): Promise<void>;
  /** Everything this person has, for a backup file. */
  exportAll(userId: string): Promise<Backup>;
  /** Puts a backup file back, replacing what is there for this person. */
  importAll(userId: string, backup: Backup): Promise<void>;
}

/** The backup file's shape. Versioned, so a future reader knows what it has. */
export interface Backup {
  app: 'clearpath';
  version: 1;
  savedAt: string;
  manifestations: Manifestation[];
  marbles: Marble[];
  jars: Jar[];
  preferences: Preferences | null;
}

/** The slice of the Web Storage API the local store needs. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
