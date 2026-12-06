import { normaliseManifestation } from './record';
import type { Checkin, ClearPathStore, KeyValueStorage, Manifestation } from './types';

/** Also the key a backup file is written from and restored into. */
export const STORAGE_KEY = 'clearpath/v1';

interface Snapshot {
  manifestations: Manifestation[];
  checkins: Checkin[];
}

const empty: Snapshot = { manifestations: [], checkins: [] };

function read(storage: KeyValueStorage): Snapshot {
  return parse(storage.getItem(STORAGE_KEY));
}

/**
 * A stored snapshot, read defensively. Corrupt or hand-edited storage must not
 * take the app down, and a record written by an older build is filled in
 * rather than dropped.
 */
export function parse(raw: string | null): Snapshot {
  if (!raw) return empty;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;
    const { manifestations, checkins } = parsed as Record<string, unknown>;
    return {
      manifestations: Array.isArray(manifestations)
        ? manifestations
            .map(normaliseManifestation)
            .filter((record): record is Manifestation => record !== null)
        : [],
      checkins: Array.isArray(checkins) ? (checkins as Checkin[]) : [],
    };
  } catch {
    return empty;
  }
}

function write(storage: KeyValueStorage, snapshot: Snapshot): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

/** Everything on this device, as the text of a backup file. */
export function exportSnapshot(storage: KeyValueStorage): string {
  const snapshot = read(storage);
  return `${JSON.stringify({ app: 'clearpath', version: 1, ...snapshot }, null, 2)}\n`;
}

/**
 * A backup file back onto this device, replacing what is here. Returns how
 * much came back, or null when the text is not one of our backups — the
 * caller says so kindly rather than wiping anything.
 */
export function importSnapshot(
  storage: KeyValueStorage,
  json: string,
): { manifestations: number; checkins: number } | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const raw = parsed as Record<string, unknown>;
  if (!Array.isArray(raw.manifestations) && !Array.isArray(raw.checkins)) return null;

  const snapshot = parse(JSON.stringify(raw));
  write(storage, snapshot);
  return {
    manifestations: snapshot.manifestations.length,
    checkins: snapshot.checkins.length,
  };
}

/**
 * Browser-local store. Private by default: nothing here leaves the device in
 * the MVP, which is also why the static export has no server to send it to.
 */
export function createLocalStore(storage: KeyValueStorage): ClearPathStore {
  return {
    async listManifestations(userId) {
      return read(storage)
        .manifestations.filter((record) => record.userId === userId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async getManifestation(userId, id) {
      return (
        read(storage).manifestations.find(
          (record) => record.id === id && record.userId === userId,
        ) ?? null
      );
    },
    async saveManifestation(record) {
      const snapshot = read(storage);
      const others = snapshot.manifestations.filter((existing) => existing.id !== record.id);
      write(storage, { ...snapshot, manifestations: [...others, record] });
    },
    async deleteManifestation(userId, id) {
      const snapshot = read(storage);
      const target = snapshot.manifestations.find(
        (record) => record.id === id && record.userId === userId,
      );
      if (!target) return;
      write(storage, {
        manifestations: snapshot.manifestations.filter((record) => record.id !== id),
        checkins: snapshot.checkins.filter((record) => record.manifestationId !== id),
      });
    },
    async listCheckins(userId, manifestationId) {
      return read(storage)
        .checkins.filter(
          (record) => record.userId === userId && record.manifestationId === manifestationId,
        )
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async recordCheckin(record) {
      const snapshot = read(storage);
      const others = snapshot.checkins.filter((existing) => existing.id !== record.id);
      write(storage, { ...snapshot, checkins: [...others, record] });
    },
  };
}

/** `window.localStorage`, or null when there is none (server render, private mode). */
export function browserStorage(): KeyValueStorage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}
