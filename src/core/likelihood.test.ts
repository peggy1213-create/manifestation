import { describe, expect, it } from 'vitest';
import {
  clampLikelihood,
  LIKELIHOOD_MAX,
  LIKELIHOOD_MIN,
  SMALLER_WISH_BELOW,
  suggestsSmallerWish,
} from './likelihood';

describe('clampLikelihood', () => {
  it('holds the answer inside 1–10', () => {
    expect(clampLikelihood(0)).toBe(LIKELIHOOD_MIN);
    expect(clampLikelihood(99)).toBe(LIKELIHOOD_MAX);
    expect(clampLikelihood(6.4)).toBe(6);
    expect(clampLikelihood(Number.NaN)).toBe(LIKELIHOOD_MIN);
  });
});

describe('suggestsSmallerWish', () => {
  it('offers a smaller wish below 4, and nothing at 4 or above', () => {
    for (let value = LIKELIHOOD_MIN; value < SMALLER_WISH_BELOW; value += 1) {
      expect(suggestsSmallerWish(value)).toBe(true);
    }
    for (let value = SMALLER_WISH_BELOW; value <= LIKELIHOOD_MAX; value += 1) {
      expect(suggestsSmallerWish(value)).toBe(false);
    }
  });

  it('says nothing before the question is answered', () => {
    expect(suggestsSmallerWish(null)).toBe(false);
  });
});
