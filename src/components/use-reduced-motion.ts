'use client';

import { useEffect, useState } from 'react';

/**
 * Whether the reader has asked for less movement.
 *
 * globals.css already flattens CSS animations and transitions for them, but a
 * breathing ring driven from React state is not a CSS animation: it has to be
 * asked not to move. Starts false, which is what the prerender assumes, and
 * corrects itself after mount.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
