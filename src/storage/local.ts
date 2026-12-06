import type { Checkin, ClearPathStore, KeyValueStorage, Manifestation, Marble } from './types';

const KEY = 'clearpath/v1';

interface Snapshot {
  manifestations: Manifestation[];
  checkins: Checkin[];
  marbles: Marble[];
}

const empty: Snapshot = { manifestations: [], checkins: [], marbles: [] };

function read(storage: KeyValueStorage): Snapshot {
  const raw = storage.getItem(KEY);
  if (!raw) return empty;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;
    const { manifestations, checkins, marbles } = parsed as Partial<Snapshot>;
    return {
      manifestations: Array.isArray(manifestations) ? manifestations : [],
      checkins: Array.isArray(checkins) ? checkins : [],
      // Added after the first release, so a snapshot written before it has none.
      marbles: Array.isArray(marbles) ? marbles : [],
    };
  } catch {
    // Corrupt or hand-edited storage must not take the app down.
    return empty;
  }
}

function write(storage: KeyValueStorage, snapshot: Snapshot): void {
  storage.setItem(KEY, JSON.stringify(snapshot));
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
        marbles: snapshot.marbles.filter((record) => record.manifestationId !== id),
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
    async listMarbles(userId, manifestationId) {
      return read(storage)
        .marbles.filter(
          (record) => record.userId === userId && record.manifestationId === manifestationId,
        )
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async recordMarble(record) {
      const snapshot = read(storage);
      // Same id, same day: the second rehearsal of a day replaces the first
      // rather than adding a marble beside it.
      const others = snapshot.marbles.filter((existing) => existing.id !== record.id);
      write(storage, { ...snapshot, marbles: [...others, record] });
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
