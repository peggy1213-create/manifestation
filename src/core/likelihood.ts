/**
 * 可能性 1–10 — how likely this looks to the person writing it, in their own
 * reckoning. It is not a score of them and nothing is withheld on the strength
 * of it: a low number only means the wish is probably bigger than the next
 * step, so the app offers to make the wish smaller.
 */
export const LIKELIHOOD_MIN = 1;
export const LIKELIHOOD_MAX = 10;

/** Below this, the builder offers a smaller wish — kindly, and as an offer. */
export const SMALLER_WISH_BELOW = 4;

export function clampLikelihood(value: number): number {
  if (!Number.isFinite(value)) return LIKELIHOOD_MIN;
  return Math.min(LIKELIHOOD_MAX, Math.max(LIKELIHOOD_MIN, Math.round(value)));
}

/** Whether to offer a smaller wish. Null (not answered yet) offers nothing. */
export function suggestsSmallerWish(value: number | null): boolean {
  return value !== null && clampLikelihood(value) < SMALLER_WISH_BELOW;
}
