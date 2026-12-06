import { createLocalStore } from './local';
import type { ClearPathStore, KeyValueStorage } from './types';

/** Web Storage with nothing behind it. Lives as long as the page does. */
export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

/**
 * In-memory store, for tests and for rendering before localStorage is
 * available. Deliberately the same implementation as the local store with its
 * storage swapped out, so the two cannot drift apart.
 */
export function createMemoryStore(): ClearPathStore {
  return createLocalStore(createMemoryStorage());
}
