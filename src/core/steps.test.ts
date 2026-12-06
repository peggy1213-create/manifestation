import { describe, expect, it } from 'vitest';
import {
  emptyStep,
  hasAnyStep,
  MAX_STEPS,
  parseSteps,
  STEP_MAX_LENGTH,
  stepsFromText,
  stepsToText,
  type StepDraft,
} from './steps';

const drafts: StepDraft[] = [
  { what: ' 打開昨天的檔案 ', when: ' 早上七點 ', where: ' 書桌 ' },
  { what: '', when: '通勤的時候', where: '公車上' },
  { what: '寫十分鐘', when: '', where: '' },
];

describe('parseSteps', () => {
  it('keeps the rows with an action, trimmed and numbered in order', () => {
    expect(parseSteps(drafts)).toEqual([
      { index: 1, what: '打開昨天的檔案', when: '早上七點', where: '書桌' },
      { index: 2, what: '寫十分鐘', when: '', where: '' },
    ]);
  });

  it('drops a blank row rather than complaining about it', () => {
    expect(parseSteps([emptyStep, emptyStep])).toEqual([]);
    expect(hasAnyStep([emptyStep])).toBe(false);
    expect(hasAnyStep(drafts)).toBe(true);
  });

  it('lets a step stand without a time or a place', () => {
    expect(parseSteps([{ what: '走出門', when: '', where: '' }])).toHaveLength(1);
  });
});

describe('one action per line', () => {
  it('round-trips the actions through the textarea', () => {
    expect(stepsToText(drafts)).toBe(' 打開昨天的檔案 \n\n寫十分鐘');
    expect(stepsFromText('a\nb')).toEqual([
      { what: 'a', when: '', where: '' },
      { what: 'b', when: '', where: '' },
    ]);
  });

  it('keeps each line its own time and place when another line is edited', () => {
    const existing = stepsFromText('打開檔案\n寫十分鐘');
    existing[1] = { ...existing[1]!, when: '早上七點', where: '書桌' };

    const edited = stepsFromText('打開昨天的檔案\n寫十分鐘', existing);
    expect(edited[1]).toEqual({ what: '寫十分鐘', when: '早上七點', where: '書桌' });
  });

  it('caps the list and the length of a line', () => {
    expect(
      stepsFromText(
        Array(MAX_STEPS + 4)
          .fill('走路')
          .join('\n'),
      ),
    ).toHaveLength(MAX_STEPS);
    expect(stepsFromText('走'.repeat(STEP_MAX_LENGTH + 10))[0]?.what).toHaveLength(STEP_MAX_LENGTH);
  });

  it('keeps the empty line someone is about to type on', () => {
    expect(stepsFromText('走路\n')).toHaveLength(2);
  });
});
