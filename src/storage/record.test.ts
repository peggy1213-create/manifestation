import { describe, expect, it } from 'vitest';
import { blankManifestation, statusFor } from './record';
import type { Manifestation } from './types';

const blank = blankManifestation({
  id: 'm1',
  userId: 'local',
  startDate: '2026-12-06',
  now: '2026-12-06T01:00:00.000Z',
});

const whole: Manifestation = {
  ...blank,
  woop: {
    wish: '每週跑三次',
    outcome: '呼吸變順',
    obstacle: '下班太累',
    plan: { cue: '下班回到家', action: '換上跑鞋' },
  },
};

describe('blankManifestation', () => {
  it('starts as a draft with one empty step and no answer yet', () => {
    expect(blank.status).toBe('draft');
    expect(blank.likelihood).toBeNull();
    expect(blank.steps).toEqual([{ what: '', when: '', where: '' }]);
    expect(blank.releasedAt).toBeNull();
  });
});

describe('statusFor', () => {
  it('is a draft until the WOOP is whole', () => {
    expect(statusFor(blank)).toBe('draft');
    expect(statusFor({ ...blank, woop: { ...whole.woop, obstacle: '' } })).toBe('draft');
  });

  it('is walking once wish, outcome, obstacle and plan are all there', () => {
    expect(statusFor(whole)).toBe('walking');
  });

  it('leaves 放下 alone: editing a released 顯化 does not pick it back up', () => {
    expect(statusFor({ ...whole, status: 'released' })).toBe('released');
  });
});
