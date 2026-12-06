import type { KeyValueStorage } from './types';

const KEY = 'clearpath/explainer-read/v1';

/**
 * Whether the "this stays on your device" explainer has been read. It is the
 * first thing anyone sees, and once read it does not come back: the same
 * promise is repeated in the footer of every page.
 */
export function explainerRead(storage: KeyValueStorage | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(KEY) === 'yes';
  } catch {
    return false;
  }
}

export function markExplainerRead(storage: KeyValueStorage | null): void {
  if (!storage) return;
  try {
    storage.setItem(KEY, 'yes');
  } catch {
    // Private mode with storage denied: the explainer shows again. Harmless.
  }
}
