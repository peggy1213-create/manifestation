import type { Board } from '@/core/board';
import type { Checkin, ClearPathStore, Manifestation } from './types';

/** In-memory store, for tests and for rendering before storage is available. */
export function createMemoryStore(): ClearPathStore {
  const manifestations = new Map<string, Manifestation>();
  const checkins = new Map<string, Checkin>();
  const boards = new Map<string, Board>();
  const boardKey = (userId: string, manifestationId: string) => `${userId}/${manifestationId}`;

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
      boards.delete(boardKey(userId, id));
    },
    async listCheckins(userId, manifestationId) {
      return [...checkins.values()]
        .filter((record) => record.userId === userId && record.manifestationId === manifestationId)
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async recordCheckin(record) {
      checkins.set(record.id, record);
    },
    async getBoard(userId, manifestationId) {
      return boards.get(boardKey(userId, manifestationId)) ?? null;
    },
    async saveBoard(board) {
      boards.set(boardKey(board.userId, board.manifestationId), board);
    },
  };
}
