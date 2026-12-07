import { describe, expect, it } from 'vitest';
import { buildShareSummary, formatShareSummary, type ShareLabels } from './share';
import type { Marble } from './jar';

const START = '2026-01-01';

const labels: ShareLabels = {
  heading: '顯化練習',
  weeksLine: '第 {weeks} 週',
  jarLine: '裝滿 {filled} 罐，這一罐 {inJar} 顆',
  weekLine: '第 {week} 週：{counts}',
  kindCount: '{label} {count}',
  kinds: { step: '小行動', rehearsal: '排練', adjust: '調整' },
  footer: 'Clear Path 顯化',
};

const marbles: Marble[] = [
  { date: '2026-01-01', kind: 'step' },
  { date: '2026-01-02', kind: 'step' },
  { date: '2026-01-02', kind: 'rehearsal' },
  { date: '2026-01-09', kind: 'adjust' },
];

describe('buildShareSummary', () => {
  it('counts weeks, jars and kinds', () => {
    const summary = buildShareSummary(START, '2026-01-10', marbles);
    expect(summary.weeks).toBe(2);
    expect(summary.jar).toMatchObject({ total: 4, filled: 0, inCurrentJar: 4 });
    expect(summary.byKind).toEqual({ step: 2, rehearsal: 1, adjust: 1 });
    expect(summary.perWeek).toHaveLength(2);
  });
});

describe('formatShareSummary', () => {
  const text = formatShareSummary(buildShareSummary(START, '2026-01-10', marbles), labels);

  it('reports what was done, week by week', () => {
    expect(text).toContain('第 2 週');
    expect(text).toContain('第 1 週：小行動 2 · 排練 1 · 調整 0');
    expect(text).toContain('第 2 週：小行動 0 · 排練 0 · 調整 1');
    expect(text).toContain('裝滿 0 罐，這一罐 4 顆');
    expect(text.trim().endsWith('Clear Path 顯化')).toBe(true);
  });

  it('leaves no placeholder unfilled', () => {
    expect(text).not.toMatch(/\{\w+\}/);
  });

  it('carries nothing a person wrote in their own words', () => {
    // The 願望 and the 足跡 are the two things someone writes here, and the
    // summary is built from counts and dates, so neither can reach it. This is
    // the privacy promise on the Privacy page, as a test.
    const wish = '每天早上專心寫作三十分鐘';
    const note = '今天只寫了十分鐘，但坐下來了';
    expect(text).not.toContain(wish);
    expect(text).not.toContain(note);
    // Not even a date: a date plus a public post is a place someone was.
    expect(text).not.toContain('2026-01-01');
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });
});
