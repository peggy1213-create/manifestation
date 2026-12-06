import {
  defaultPreferences,
  type ClearPathStore,
  type Jar,
  type KeyValueStorage,
  type Manifestation,
  type Marble,
  type Preferences,
} from './types';

const KEY = 'clearpath/v1';

interface Snapshot {
  manifestations: Manifestation[];
  marbles: Marble[];
  jars: Jar[];
  preferences: Preferences[];
}

const empty = (): Snapshot => ({ manifestations: [], marbles: [], jars: [], preferences: [] });

function array<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function read(storage: KeyValueStorage): Snapshot {
  const raw = storage.getItem(KEY);
  if (!raw) return empty();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty();
    const snapshot = parsed as Partial<Snapshot>;
    return {
      manifestations: array<Manifestation>(snapshot.manifestations),
      marbles: array<Marble>(snapshot.marbles),
      jars: array<Jar>(snapshot.jars),
      preferences: array<Preferences>(snapshot.preferences),
    };
  } catch {
    // Corrupt or hand-edited storage must not take the app down.
    return empty();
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
  const mutate = (change: (snapshot: Snapshot) => Snapshot): void => {
    write(storage, change(read(storage)));
  };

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
      mutate((snapshot) => ({
        ...snapshot,
        manifestations: [
          ...snapshot.manifestations.filter((existing) => existing.id !== record.id),
          record,
        ],
      }));
    },
    async deleteManifestation(userId, id) {
      mutate((snapshot) => {
        const target = snapshot.manifestations.find(
          (record) => record.id === id && record.userId === userId,
        );
        if (!target) return snapshot;
        return {
          ...snapshot,
          manifestations: snapshot.manifestations.filter((record) => record.id !== id),
          marbles: snapshot.marbles.filter((record) => record.manifestationId !== id),
          jars: snapshot.jars.filter((record) => record.manifestationId !== id),
        };
      });
    },
    async listMarbles(userId, manifestationId) {
      return read(storage)
        .marbles.filter(
          (record) => record.userId === userId && record.manifestationId === manifestationId,
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    },
    async addMarbles(records) {
      if (records.length === 0) return;
      mutate((snapshot) => {
        const added = new Set(records.map((record) => record.id));
        return {
          ...snapshot,
          marbles: [...snapshot.marbles.filter((existing) => !added.has(existing.id)), ...records],
        };
      });
    },
    async listJars(userId, manifestationId) {
      return read(storage)
        .jars.filter(
          (record) =>
            record.userId === userId &&
            (manifestationId === undefined || record.manifestationId === manifestationId),
        )
        .sort((a, b) => a.sealedOn.localeCompare(b.sealedOn) || a.index - b.index);
    },
    async sealJar(record) {
      mutate((snapshot) => ({
        ...snapshot,
        jars: [...snapshot.jars.filter((existing) => existing.id !== record.id), record],
      }));
    },
    async getPreferences(userId) {
      return (
        read(storage).preferences.find((record) => record.userId === userId) ??
        defaultPreferences(userId)
      );
    },
    async savePreferences(record) {
      mutate((snapshot) => ({
        ...snapshot,
        preferences: [
          ...snapshot.preferences.filter((existing) => existing.userId !== record.userId),
          record,
        ],
      }));
    },
    async exportAll(userId) {
      const snapshot = read(storage);
      const mine = <T extends { userId: string }>(records: T[]) =>
        records.filter((record) => record.userId === userId);
      return {
        app: 'clearpath',
        version: 1,
        savedAt: new Date().toISOString(),
        manifestations: mine(snapshot.manifestations),
        marbles: mine(snapshot.marbles),
        jars: mine(snapshot.jars),
        preferences: snapshot.preferences.find((record) => record.userId === userId) ?? null,
      };
    },
    async importAll(userId, backup) {
      // A backup file belongs to whoever is restoring it: stamp the userId
      // rather than trusting what is in the file.
      const own = <T extends { userId: string }>(records: readonly T[]): T[] =>
        records.map((record) => ({ ...record, userId }));

      mutate((snapshot) => {
        const others = <T extends { userId: string }>(records: T[]) =>
          records.filter((record) => record.userId !== userId);
        return {
          manifestations: [...others(snapshot.manifestations), ...own(backup.manifestations)],
          marbles: [...others(snapshot.marbles), ...own(backup.marbles)],
          jars: [...others(snapshot.jars), ...own(backup.jars)],
          preferences: [
            ...others(snapshot.preferences),
            ...(backup.preferences ? [{ ...backup.preferences, userId }] : []),
          ],
        };
      });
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
