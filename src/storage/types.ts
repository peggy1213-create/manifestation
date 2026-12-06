import type { IsoDate } from '@/core/date';
import type { StepDraft } from '@/core/steps';
import type { Woop } from '@/core/woop';

/**
 * How a 顯化 stands. None of these is a verdict on the person:
 *
 *  - `draft`    still being written in the builder; autosaved after every step.
 *  - `walking`  written down, and on the 66-day path.
 *  - `released` 放下 — set down on purpose. It stays on the shelf, and it can
 *               be picked up again.
 */
export type ManifestationStatus = 'draft' | 'walking' | 'released';

export interface Manifestation {
  id: string;
  /** Scopes every read and write. No store function reads across users. */
  userId: string;
  woop: Woop;
  /** 過程步驟, as the builder holds them: one action per line, each with a
   * time and a place. Blank rows are kept so a half-typed list reloads intact. */
  steps: StepDraft[];
  /** 可能性 1–10 in the person's own reckoning, or null before they answer. */
  likelihood: number | null;
  status: ManifestationStatus;
  /** Day 1 of the 66-day path. */
  startDate: IsoDate;
  createdAt: string;
  updatedAt: string;
  /** When it was 放下, or null. */
  releasedAt: string | null;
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
}

/** The slice of the Web Storage API the local store needs. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
