import type {
  CardDrawRecord,
  Checkin,
  ClearPathStore,
  KeyValueStorage,
  Manifestation,
} from './types';

const KEY = 'clearpath/v1';

interface Snapshot {
  manifestations: Manifestation[];
  checkins: Checkin[];
  cardDraws: CardDrawRecord[];
}

const empty: Snapshot = { manifestations: [], checkins: [], cardDraws: [] };

function read(storage: KeyValueStorage): Snapshot {
  const raw = storage.getItem(KEY);
  if (!raw) return empty;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;
    const { manifestations, checkins, cardDraws } = parsed as Partial<Snapshot>;
    return {
      manifestations: Array.isArray(manifestations) ? manifestations : [],
      checkins: Array.isArray(checkins) ? checkins : [],
      cardDraws: Array.isArray(cardDraws) ? cardDraws : [],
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
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async recordCheckin(record) {
      const snapshot = read(storage);
      const others = snapshot.checkins.filter((existing) => existing.id !== record.id);
      write(storage, { ...snapshot, checkins: [...others, record] });
    },
    async getCardDraw(userId, date) {
      return (
        read(storage).cardDraws.find(
          (record) => record.userId === userId && record.date === date,
        ) ?? null
      );
    },
    async listCardDraws(userId) {
      return read(storage)
        .cardDraws.filter((record) => record.userId === userId)
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async saveCardDraw(record) {
      const snapshot = read(storage);
      // One row a day: the day's draw is replaced, never appended to.
      const others = snapshot.cardDraws.filter(
        (existing) => !(existing.userId === record.userId && existing.date === record.date),
      );
      write(storage, { ...snapshot, cardDraws: [...others, record] });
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

/**
 * The one person on this device. Nothing here leaves the browser in the MVP,
 * so there is no account to scope by yet — but every store function still
 * takes a userId, so the same calls work unchanged once a Worker and D1 are
 * behind them (CLAUDE.md, "Conventions").
 */
export const LOCAL_USER_ID = 'local';
