import type { Checkin, ClearPathStore, Manifestation, Marble } from './types';

/** In-memory store, for tests and for rendering before storage is available. */
export function createMemoryStore(): ClearPathStore {
  const manifestations = new Map<string, Manifestation>();
  const checkins = new Map<string, Checkin>();
  const marbles = new Map<string, Marble>();

  return {
    async listManifestations(userId) {
      return [...manifestations.values()]
        .filter((record) => record.userId === userId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async getManifestation(userId, id) {
      const record = manifestations.get(id);
      return record && record.userId === userId ? record : null;
    },
    async saveManifestation(record) {
      manifestations.set(record.id, record);
    },
    async deleteManifestation(userId, id) {
      const record = manifestations.get(id);
      if (!record || record.userId !== userId) return;
      manifestations.delete(id);
      for (const [key, checkin] of checkins) {
        if (checkin.manifestationId === id) checkins.delete(key);
      }
      for (const [key, marble] of marbles) {
        if (marble.manifestationId === id) marbles.delete(key);
      }
    },
    async listCheckins(userId, manifestationId) {
      return [...checkins.values()]
        .filter((record) => record.userId === userId && record.manifestationId === manifestationId)
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async recordCheckin(record) {
      checkins.set(record.id, record);
    },
    async listMarbles(userId, manifestationId) {
      return [...marbles.values()]
        .filter((record) => record.userId === userId && record.manifestationId === manifestationId)
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async recordMarble(record) {
      // Keyed by the derived id, so one day is one marble.
      marbles.set(record.id, record);
    },
  };
}
