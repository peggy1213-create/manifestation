import type { IsoDate } from '@/core/date';
import type { MarbleKind } from '@/core/jar';
import type { Woop } from '@/core/woop';

export interface Manifestation {
  id: string;
  /** Scopes every read and write. No store function reads across users. */
  userId: string;
  woop: Woop;
  /** Day 1 of the 66-day path. */
  startDate: IsoDate;
  createdAt: string;
}

/** 記下今天 — one marble in the jar, and one footprint on the path. */
export interface Checkin {
  id: string;
  userId: string;
  manifestationId: string;
  date: IsoDate;
  /** Which of the three moves it was. */
  kind: MarbleKind;
  /** Private by default: note text never leaves the browser. */
  note: string;
}

/** The only preference there is. Sound is off until someone asks for it. */
export interface Settings {
  soundOn: boolean;
}

export const defaultSettings: Settings = { soundOn: false };

/**
 * A backup, as it lands in a file someone keeps. `app` and `version` are what
 * tell an imported file apart from any other JSON on a phone.
 */
export interface Backup {
  app: 'clearpath';
  version: 1;
  exportedAt: string;
  manifestations: Manifestation[];
  checkins: Checkin[];
  settings: Settings;
}

/**
 * Every function takes a userId and scopes by it, so the same contract holds
 * when this moves behind a Worker and D1 (CLAUDE.md, "Conventions").
 */
export interface ClearPathStore {
  listManifestations(userId: string): Promise<Manifestation[]>;
  getManifestation(userId: string, id: string): Promise<Manifestation | null>;
  saveManifestation(record: Manifestation): Promise<void>;
  deleteManifestation(userId: string, id: string): Promise<void>;
  listCheckins(userId: string, manifestationId: string): Promise<Checkin[]>;
  recordCheckin(record: Checkin): Promise<void>;
  /** Taking a marble back out, for the day someone taps the wrong one. */
  removeCheckin(userId: string, id: string): Promise<void>;
  readSettings(userId: string): Promise<Settings>;
  saveSettings(userId: string, settings: Settings): Promise<void>;
  /** Everything this person has, for the file they keep. */
  exportAll(userId: string): Promise<Backup>;
  /** Replaces everything this person has with the backup's contents. */
  importAll(userId: string, backup: Backup): Promise<void>;
  /** 刪除全部 — leaves nothing of this person behind. */
  deleteEverything(userId: string): Promise<void>;
}

/** The slice of the Web Storage API the local store needs. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
