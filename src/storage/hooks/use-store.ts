'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { openStore, type ClearPathStore, type StoreStatus } from '../store';

/**
 * One store for the whole app, opened the first time a hook asks for it.
 *
 * It is a module singleton rather than a context: there is exactly one
 * localStorage per browser, so a second store would be a second copy of the
 * same document, able to disagree with the first.
 */
let store: ClearPathStore | null = null;

export function appStore(): ClearPathStore {
  store ??= openStore();
  return store;
}

/** Replaces the store. For tests and for the styleguide's demo data. */
export function setAppStore(next: ClearPathStore | null): void {
  store = next;
}

export function useStore(): ClearPathStore {
  return appStore();
}

/**
 * Re-renders on every write. The store's revision counter is the snapshot, so
 * React compares a number instead of a whole document — and a component that
 * reads a list gets a fresh array each render without useSyncExternalStore
 * complaining about an unstable snapshot.
 */
export function useStoreRevision(): number {
  const current = useStore();
  const subscribe = useCallback((listener: () => void) => current.subscribe(listener), [current]);
  return useSyncExternalStore(
    subscribe,
    () => current.revision(),
    // The server render has no storage; revision 0 matches the empty document.
    () => 0,
  );
}

export function useStorageStatus(): StoreStatus {
  const current = useStore();
  useStoreRevision();
  return current.status();
}
