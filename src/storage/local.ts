import {
  defaultSettings,
  type Backup,
  type Checkin,
  type ClearPathStore,
  type KeyValueStorage,
  type Manifestation,
  type Settings,
} from './types';

const KEY = 'clearpath/v1';

interface Snapshot {
  manifestations: Manifestation[];
  checkins: Checkin[];
  settings: Settings;
}

const empty: Snapshot = { manifestations: [], checkins: [], settings: defaultSettings };

function read(storage: KeyValueStorage): Snapshot {
  const raw = storage.getItem(KEY);
  if (!raw) return empty;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;
    const { manifestations, checkins, settings } = parsed as Partial<Snapshot>;
    return {
      manifestations: Array.isArray(manifestations) ? manifestations : [],
      checkins: Array.isArray(checkins) ? checkins : [],
      settings: { soundOn: settings?.soundOn === true },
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
        ...snapshot,
        manifestations: snapshot.manifestations.filter((record) => record.id !== id),
        checkins: snapshot.checkins.filter((record) => record.manifestationId !== id),
      });
    },
    async listCheckins(userId, manifestationId) {
      return read(storage)
        .checkins.filter(
          (record) => record.userId === userId && record.manifestationId === manifestationId,
        )
        .sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind));
    },
    async recordCheckin(record) {
      const snapshot = read(storage);
      const others = snapshot.checkins.filter((existing) => existing.id !== record.id);
      write(storage, { ...snapshot, checkins: [...others, record] });
    },
    async removeCheckin(userId, id) {
      const snapshot = read(storage);
      write(storage, {
        ...snapshot,
        checkins: snapshot.checkins.filter(
          (record) => !(record.id === id && record.userId === userId),
        ),
      });
    },
    async readSettings() {
      return read(storage).settings;
    },
    async saveSettings(_userId, settings) {
      write(storage, { ...read(storage), settings });
    },
    async exportAll(userId) {
      const snapshot = read(storage);
      return {
        app: 'clearpath',
        version: 1,
        exportedAt: new Date().toISOString(),
        manifestations: snapshot.manifestations.filter((record) => record.userId === userId),
        checkins: snapshot.checkins.filter((record) => record.userId === userId),
        settings: snapshot.settings,
      } satisfies Backup;
    },
    async importAll(userId, backup) {
      const snapshot = read(storage);
      // A restore replaces this person's practice rather than merging into it:
      // merging two half-remembered copies is how a jar ends up with marbles
      // nobody recognises. The Settings page says so before it runs.
      write(storage, {
        manifestations: [
          ...snapshot.manifestations.filter((record) => record.userId !== userId),
          ...backup.manifestations.map((record) => ({ ...record, userId })),
        ],
        checkins: [
          ...snapshot.checkins.filter((record) => record.userId !== userId),
          ...backup.checkins.map((record) => ({ ...record, userId })),
        ],
        settings: backup.settings,
      });
    },
    async deleteEverything(userId) {
      const snapshot = read(storage);
      const mine = (record: { userId: string }) => record.userId === userId;
      const remaining = {
        manifestations: snapshot.manifestations.filter((record) => !mine(record)),
        checkins: snapshot.checkins.filter((record) => !mine(record)),
      };
      // Nothing of this person is left in the key — not an empty shell of their
      // records, and not their settings.
      if (remaining.manifestations.length === 0 && remaining.checkins.length === 0) {
        storage.removeItem(KEY);
        return;
      }
      write(storage, { ...remaining, settings: defaultSettings });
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
