import { browserStorage, createLocalStore } from './local';
import { createMemoryStore } from './memory';
import type { ClearPathStore } from './types';

/**
 * Who the person is, as far as this build is concerned.
 *
 * There is no sign-in yet (CLAUDE.md, "MVP shape"), but every store function
 * takes a userId and scopes by it, so the day Google sign-in arrives nothing
 * below this line changes.
 */
export const LOCAL_USER = 'local';

/**
 * The store for this browser. Returns a throwaway in-memory store where there
 * is no localStorage — a prerender, or a browser with storage switched off —
 * so a page still renders instead of throwing. Nothing is persisted then, which
 * is the truthful outcome rather than a silent one: the UI shows an empty jar.
 */
export function clientStore(): ClearPathStore {
  const storage = browserStorage();
  return storage ? createLocalStore(storage) : createMemoryStore();
}

/** An id for something new. Opaque, and never leaves the device. */
export function newId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${random}`;
}
