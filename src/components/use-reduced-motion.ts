'use client';

import { useEffect, useState } from 'react';

/**
 * Whether the reader asked for less movement. globals.css already shortens
 * every transition under `prefers-reduced-motion`, which is enough for a fade
 * — but a card that still turns over, only instantly, is a flash rather than a
 * flip. Components read this to drop the movement altogether.
 *
 * Starts false and settles after mount, because the static export has no
 * request to read the preference from.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
