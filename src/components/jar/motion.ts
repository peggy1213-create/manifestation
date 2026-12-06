/**
 * Whether this reader has asked for less movement.
 *
 * The CSS already stops the marbles animating; this is for the JavaScript that
 * waits for an animation to finish. Without it, someone with reduced motion
 * would sit through a pause with nothing moving in it.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
