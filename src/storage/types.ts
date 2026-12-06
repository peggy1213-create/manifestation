import type { Board } from '@/core/board';
import type { IsoDate } from '@/core/date';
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

/** 記下今天 — one footprint on the path. */
export interface Checkin {
  id: string;
  userId: string;
  manifestationId: string;
  date: IsoDate;
  /** Private by default: note text stays in the browser in the MVP. */
  note: string;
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
  /** The 顯化板 for one 顯化, or null before anything has been put on it. */
  getBoard(userId: string, manifestationId: string): Promise<Board | null>;
  saveBoard(board: Board): Promise<void>;
}

/** The slice of the Web Storage API the local store needs. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
