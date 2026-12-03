import { describe, expect, it } from 'vitest';
import {
  FIELD_MAX_LENGTH,
  LIKELIHOOD_SMALLER_WISH_BELOW,
  MAX_STEPS,
  STEP_MAX_LENGTH,
  WISH_MAX_LENGTH,
  emptyManifestationDraft,
  hasIfThen,
  ifThenSentence,
  isCompleteManifestation,
  normaliseManifestation,
  stepAt,
  suggestsSmallerWish,
  toWoop,
  validateManifestation,
  type ManifestationDraft,
} from './manifestation';

const draft: ManifestationDraft = {
  wish: '每週跑三次',
  why: '想要有力氣陪小孩玩',
  outcome: '呼吸變順，睡得比較好',
  obstacle: '下班後覺得太累，就不想換衣服',
  ifCue: '下班回到家',
  thenAction: '先換上跑鞋，走出門五分鐘',
  steps: ['換上跑鞋', '走到巷口'],
  likelihood: 4,
  status: 'active',
  startDate: '2026-12-01',
};

describe('validateManifestation', () => {
  it('finds nothing wrong with a complete 顯化', () => {
    expect(validateManifestation(draft)).toEqual([]);
    expect(isCompleteManifestation(draft)).toBe(true);
  });

  it('reports every missing field at once, in form order', () => {
    expect(validateManifestation({ ...emptyManifestationDraft, likelihood: 3 })).toEqual([
      { field: 'wish', reason: 'empty' },
      { field: 'outcome', reason: 'empty' },
      { field: 'obstacle', reason: 'empty' },
      { field: 'ifCue', reason: 'empty' },
      { field: 'thenAction', reason: 'empty' },
      { field: 'steps', reason: 'empty' },
    ]);
  });

  it('lets 為什麼 stay empty', () => {
    expect(validateManifestation({ ...draft, why: '' })).toEqual([]);
  });

  it('treats whitespace as empty', () => {
    expect(validateManifestation({ ...draft, obstacle: '  \n ' })).toEqual([
      { field: 'obstacle', reason: 'empty' },
    ]);
  });

  it('refuses an outcome with no obstacle and no plan', () => {
    expect(isCompleteManifestation({ ...draft, obstacle: '', ifCue: '', thenAction: '' })).toBe(
      false,
    );
  });

  it('caps the 願望 shorter than the long fields', () => {
    expect(validateManifestation({ ...draft, wish: '跑'.repeat(WISH_MAX_LENGTH + 1) })).toEqual([
      { field: 'wish', reason: 'tooLong' },
    ]);
    expect(validateManifestation({ ...draft, outcome: '好'.repeat(WISH_MAX_LENGTH + 1) })).toEqual(
      [],
    );
    expect(validateManifestation({ ...draft, outcome: '好'.repeat(FIELD_MAX_LENGTH + 1) })).toEqual(
      [{ field: 'outcome', reason: 'tooLong' }],
    );
  });

  it('wants at least one 小行動 and no more than five', () => {
    expect(validateManifestation({ ...draft, steps: [] })).toEqual([
      { field: 'steps', reason: 'empty' },
    ]);
    expect(validateManifestation({ ...draft, steps: ['   ', ''] })).toEqual([
      { field: 'steps', reason: 'empty' },
    ]);
    expect(
      validateManifestation({ ...draft, steps: Array.from({ length: MAX_STEPS + 1 }, () => '走') }),
    ).toEqual([{ field: 'steps', reason: 'tooMany' }]);
  });

  it('caps the length of one 小行動', () => {
    expect(validateManifestation({ ...draft, steps: ['走'.repeat(STEP_MAX_LENGTH + 1)] })).toEqual([
      { field: 'steps', reason: 'tooLong' },
    ]);
  });

  it('keeps likelihood a whole number from 1 to 5', () => {
    for (const likelihood of [0, 6, 3.5, Number.NaN]) {
      expect(validateManifestation({ ...draft, likelihood })).toEqual([
        { field: 'likelihood', reason: 'outOfRange' },
      ]);
    }
    for (const likelihood of [1, 2, 3, 4, 5]) {
      expect(validateManifestation({ ...draft, likelihood })).toEqual([]);
    }
  });
});

describe('suggestsSmallerWish', () => {
  it('offers a smaller 願望 below 4, and not at or above it', () => {
    expect(LIKELIHOOD_SMALLER_WISH_BELOW).toBe(4);
    expect(suggestsSmallerWish(1)).toBe(true);
    expect(suggestsSmallerWish(3)).toBe(true);
    expect(suggestsSmallerWish(4)).toBe(false);
    expect(suggestsSmallerWish(5)).toBe(false);
  });

  it('is a suggestion, not a rule: a low likelihood still validates', () => {
    expect(isCompleteManifestation({ ...draft, likelihood: 1 })).toBe(true);
  });
});

describe('normaliseManifestation', () => {
  it('trims every field and drops blank 小行動', () => {
    expect(
      normaliseManifestation({
        ...draft,
        wish: '  每週跑三次 ',
        why: ' 想陪小孩 ',
        outcome: ' 睡得比較好\t',
        obstacle: ' 太累 ',
        ifCue: ' 下班回到家 ',
        thenAction: ' 換上跑鞋 ',
        steps: [' 換上跑鞋 ', '   ', '走到巷口'],
      }),
    ).toEqual({
      ...draft,
      wish: '每週跑三次',
      why: '想陪小孩',
      outcome: '睡得比較好',
      obstacle: '太累',
      ifCue: '下班回到家',
      thenAction: '換上跑鞋',
      steps: ['換上跑鞋', '走到巷口'],
    });
  });
});

describe('toWoop and ifThenSentence', () => {
  it('reads as the WOOP it is', () => {
    expect(toWoop(draft)).toEqual({
      wish: '每週跑三次',
      outcome: '呼吸變順，睡得比較好',
      obstacle: '下班後覺得太累，就不想換衣服',
      plan: { cue: '下班回到家', action: '先換上跑鞋，走出門五分鐘' },
    });
  });

  it('writes the plan as one sentence', () => {
    expect(ifThenSentence(draft)).toBe('如果下班回到家，就先換上跑鞋，走出門五分鐘。');
  });
});

describe('hasIfThen', () => {
  it('needs both halves', () => {
    expect(hasIfThen(draft)).toBe(true);
    expect(hasIfThen({ ...draft, ifCue: '' })).toBe(false);
    expect(hasIfThen({ ...draft, thenAction: ' ' })).toBe(false);
  });
});

describe('stepAt', () => {
  it('is null outside the list', () => {
    expect(stepAt(draft, 0)).toBe('換上跑鞋');
    expect(stepAt(draft, 9)).toBeNull();
  });
});
