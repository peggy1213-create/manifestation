import { describe, expect, it } from 'vitest';
import { helplinesFor, isReachable, mentionsSelfHarm } from './safety';
import { locales } from '@/i18n/routing';

describe('helplinesFor', () => {
  it('gives every locale at least one resource a reader can actually reach', () => {
    for (const locale of locales) {
      const lines = helplinesFor(locale);
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) expect(isReachable(line)).toBe(true);
    }
  });

  it('gives zh-TW both Taiwanese lines, round the clock', () => {
    const lines = helplinesFor('zh-TW');
    expect(lines.map((line) => line.phone)).toEqual(['1925', '1995']);
    expect(lines.every((line) => line.roundTheClock)).toBe(true);
  });

  it('does not hand an English reader a single country.s phone number', () => {
    // English is read worldwide: 1925 is useless in Berlin, and so is 988.
    for (const line of helplinesFor('en')) expect(line.phone).toBeUndefined();
  });

  it('falls back to the default locale rather than returning nothing', () => {
    expect(helplinesFor('de')).toEqual(helplinesFor('zh-TW'));
    expect(helplinesFor('')).toEqual(helplinesFor('zh-TW'));
  });
});

describe('mentionsSelfHarm', () => {
  it('matches the phrases it is there for', () => {
    for (const text of [
      '我最近一直想死',
      '有時候覺得活不下去',
      '想要傷害自己',
      '我有自殘的念頭',
      'I keep thinking about suicide',
      'some days I want to die',
      "I don't want to live like this",
      'thoughts of self-harm came back',
      'Kill Myself',
    ]) {
      expect(mentionsSelfHarm(text), text).toBe(true);
    }
  });

  it('stays quiet for the ordinary writing people do here', () => {
    // A card that appears every time someone writes 「忙死了」 is a card nobody
    // reads by the week it matters.
    for (const text of [
      '',
      '今天好忙，累死了',
      '笑死，居然真的寫完了',
      '死線前一天才開始寫',
      '今天沒做到，明天再來',
      'I was dead tired but I sat down',
      'the deadline is Friday',
      'I killed the last ten minutes scrolling',
      'my goalkeeper instinct kicked in',
    ]) {
      expect(mentionsSelfHarm(text), text).toBe(false);
    }
  });

  it('reads a curly apostrophe the same as a straight one', () => {
    expect(mentionsSelfHarm('I don’t want to live')).toBe(true);
  });
});
