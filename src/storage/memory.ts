import type { CardDrawRecord, Checkin, ClearPathStore, Manifestation } from './types';

/** In-memory store, for tests and for rendering before storage is available. */
export function createMemoryStore(): ClearPathStore {
  const manifestations = new Map<string, Manifestation>();
  const checkins = new Map<string, Checkin>();
  const cardDraws = new Map<string, CardDrawRecord>();
  const drawKey = (userId: string, date: string) => `${userId}/${date}`;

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
    },
    async listCheckins(userId, manifestationId) {
      return [...checkins.values()]
        .filter((record) => record.userId === userId && record.manifestationId === manifestationId)
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async recordCheckin(record) {
      checkins.set(record.id, record);
    },
    async getCardDraw(userId, date) {
      return cardDraws.get(drawKey(userId, date)) ?? null;
    },
    async listCardDraws(userId) {
      return [...cardDraws.values()]
        .filter((record) => record.userId === userId)
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async saveCardDraw(record) {
      cardDraws.set(drawKey(record.userId, record.date), record);
    },
  };
}
