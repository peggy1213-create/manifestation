/**
 * Asks the browser to keep this site's data rather than evicting it when the
 * device runs short — the one thing we can do about "我的資料不見了" without a
 * server. Chrome and Firefox grant it silently for a site the person uses;
 * Safari ignores it. Called once, after the first 顯化 is saved: asking before
 * there is anything to keep is both rude and refused.
 */
export interface StorageManagerLike {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
}

export function storageManager(): StorageManagerLike | null {
  if (typeof navigator === 'undefined') return null;
  const manager = (navigator as Navigator & { storage?: StorageManagerLike }).storage;
  return manager ?? null;
}

/** Fire and forget: nothing in the app changes on the answer. */
export function requestPersistence(): void {
  void persistData();
}

export async function persistData(): Promise<boolean> {
  const manager = storageManager();
  if (!manager || typeof manager.persist !== 'function') return false;
  try {
    if (typeof manager.persisted === 'function' && (await manager.persisted())) return true;
    return await manager.persist();
  } catch {
    return false;
  }
}

/** Whether the browser has already promised to keep the data. */
export async function isPersisted(): Promise<boolean> {
  const manager = storageManager();
  if (!manager || typeof manager.persisted !== 'function') return false;
  try {
    return await manager.persisted();
  } catch {
    return false;
  }
}
