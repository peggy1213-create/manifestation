import { describe, expect, it } from 'vitest';
import {
  emptyWoop,
  FIELD_MAX_LENGTH,
  formatIfThen,
  isCompleteWoop,
  normaliseWoop,
  validateWoop,
  WISH_MAX_LENGTH,
  type Woop,
} from './woop';

const complete: Woop = {
  wish: '每週跑三次',
  outcome: '呼吸變順，睡得比較好',
  obstacle: '下班後覺得太累，就不想換衣服',
  plan: { cue: '下班回到家', action: '先換上跑鞋，走出門五分鐘' },
};

describe('validateWoop', () => {
  it('finds nothing wrong with a complete 顯化', () => {
    expect(validateWoop(complete)).toEqual([]);
    expect(isCompleteWoop(complete)).toBe(true);
  });

  it('reports every empty field at once', () => {
    expect(validateWoop(emptyWoop)).toEqual([
      { field: 'wish', reason: 'empty' },
      { field: 'outcome', reason: 'empty' },
      { field: 'obstacle', reason: 'empty' },
      { field: 'cue', reason: 'empty' },
      { field: 'action', reason: 'empty' },
    ]);
  });

  it('treats whitespace as empty', () => {
    expect(validateWoop({ ...complete, obstacle: '   \n ' })).toEqual([
      { field: 'obstacle', reason: 'empty' },
    ]);
  });

  it('requires an obstacle and a plan even when the outcome is written', () => {
    const outcomeOnly: Woop = { ...complete, obstacle: '', plan: { cue: '', action: '' } };
    expect(isCompleteWoop(outcomeOnly)).toBe(false);
  });

  it('caps the wish shorter than the other fields', () => {
    expect(validateWoop({ ...complete, wish: 'あ'.repeat(WISH_MAX_LENGTH + 1) })).toEqual([
      { field: 'wish', reason: 'tooLong' },
    ]);
    expect(validateWoop({ ...complete, outcome: '好'.repeat(WISH_MAX_LENGTH + 1) })).toEqual([]);
  });

  it('caps the long fields', () => {
    expect(validateWoop({ ...complete, outcome: '好'.repeat(FIELD_MAX_LENGTH + 1) })).toEqual([
      { field: 'outcome', reason: 'tooLong' },
    ]);
  });

  it('reports the cue and the action separately', () => {
    expect(validateWoop({ ...complete, plan: { cue: '下班回到家', action: '' } })).toEqual([
      { field: 'action', reason: 'empty' },
    ]);
  });
});

describe('normaliseWoop', () => {
  it('trims every field, nested plan included', () => {
    expect(
      normaliseWoop({
        wish: '  每週跑三次 ',
        outcome: ' 呼吸變順 ',
        obstacle: '\t太累 ',
        plan: { cue: ' 下班回到家 ', action: ' 換上跑鞋  ' },
      }),
    ).toEqual({
      wish: '每週跑三次',
      outcome: '呼吸變順',
      obstacle: '太累',
      plan: { cue: '下班回到家', action: '換上跑鞋' },
    });
  });
});

describe('formatIfThen', () => {
  it('reads as one zh-TW sentence', () => {
    expect(formatIfThen(complete.plan)).toBe('如果下班回到家，就先換上跑鞋，走出門五分鐘。');
  });
});

describe('formatIfThen in English', () => {
  it('reads as two clauses, not a translated 如果…就…', () => {
    expect(
      formatIfThen({ cue: 'I get home from work', action: 'I put my running shoes on' }, 'en'),
    ).toBe('If I get home from work, then I put my running shoes on.');
  });

  it('does not end a sentence twice', () => {
    expect(formatIfThen({ cue: '下班回到家', action: '換上跑鞋。' })).toBe(
      '如果下班回到家，就換上跑鞋。',
    );
    expect(formatIfThen({ cue: 'it is seven', action: 'I write.' }, 'en-GB')).toBe(
      'If it is seven, then I write.',
    );
  });
});
