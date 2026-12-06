/**
 * Keeps the screen awake for the three minutes, where the browser allows it.
 *
 * Safari and Firefox have no Screen Wake Lock, a locked-down browser can refuse
 * it, and it is dropped whenever the tab is hidden. All three are fine: the
 * rehearsal runs either way, so every failure here is silent.
 */
export interface HeldWakeLock {
  release(): void;
}

export async function holdWakeLock(): Promise<HeldWakeLock | null> {
  try {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return null;
    const sentinel = await navigator.wakeLock.request('screen');
    return {
      release() {
        void sentinel.release().catch(() => {});
      },
    };
  } catch {
    return null;
  }
}
