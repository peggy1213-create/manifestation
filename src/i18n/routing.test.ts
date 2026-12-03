import { describe, expect, it } from 'vitest';
import { defaultLocale, isLocale, locales, matchLocale } from './routing';

describe('isLocale', () => {
  it('accepts the locales we ship and nothing else', () => {
    expect(isLocale('zh-TW')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('zh')).toBe(false);
    expect(isLocale('en-GB')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});

describe('matchLocale', () => {
  it('takes an exact match first', () => {
    expect(matchLocale(['en', 'zh-TW'])).toBe('en');
  });

  it('sends other Chinese tags to zh-TW', () => {
    expect(matchLocale(['zh-Hant'])).toBe('zh-TW');
    expect(matchLocale(['zh-HK'])).toBe('zh-TW');
    expect(matchLocale(['zh'])).toBe('zh-TW');
  });

  it('sends other English tags to en', () => {
    expect(matchLocale(['en-GB'])).toBe('en');
    expect(matchLocale(['EN-us'])).toBe('en');
  });

  it('respects the order the browser gives', () => {
    expect(matchLocale(['fr-FR', 'en-GB', 'zh-TW'])).toBe('en');
  });

  it('falls back when nothing matches', () => {
    expect(matchLocale(['fr', 'de'])).toBe(defaultLocale);
    expect(matchLocale([])).toBe(defaultLocale);
  });

  it('only ever returns a locale we ship', () => {
    expect(locales).toContain(matchLocale(['ja']));
  });
});
