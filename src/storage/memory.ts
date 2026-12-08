import {
  defaultSettings,
  type Backup,
  type Checkin,
  type ClearPathStore,
  type Manifestation,
  type Settings,
} from './types';

/** In-memory store, for tests and for rendering before storage is available. */
export function createMemoryStore(): ClearPathStore {
  const manifestations = new Map<string, Manifestation>();
  const checkins = new Map<string, Checkin>();
  let settings: Settings = defaultSettings;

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
        .sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind));
    },
    async recordCheckin(record) {
      checkins.set(record.id, record);
    },
    async removeCheckin(userId, id) {
      const record = checkins.get(id);
      if (record?.userId === userId) checkins.delete(id);
    },
    async readSettings() {
      return settings;
    },
    async saveSettings(_userId, next) {
      settings = next;
    },
    async exportAll(userId) {
      return {
        app: 'clearpath',
        version: 1,
        exportedAt: new Date().toISOString(),
        manifestations: [...manifestations.values()].filter((record) => record.userId === userId),
        checkins: [...checkins.values()].filter((record) => record.userId === userId),
        settings,
      } satisfies Backup;
    },
    async importAll(userId, backup) {
      for (const [key, record] of manifestations) {
        if (record.userId === userId) manifestations.delete(key);
      }
      for (const [key, record] of checkins) {
        if (record.userId === userId) checkins.delete(key);
      }
      for (const record of backup.manifestations) manifestations.set(record.id, { ...record, userId });
      for (const record of backup.checkins) checkins.set(record.id, { ...record, userId });
      settings = backup.settings;
    },
    async deleteEverything(userId) {
      for (const [key, record] of manifestations) {
        if (record.userId === userId) manifestations.delete(key);
      }
      for (const [key, record] of checkins) {
        if (record.userId === userId) checkins.delete(key);
      }
      settings = defaultSettings;
    },
  };
}
