import { describe, expect, it } from 'vitest';
import { defaultLocale, isLocale, localePath, locales, matchLocale } from './routing';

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

describe('localePath', () => {
  it('keeps the page and swaps the locale', () => {
    expect(localePath('/zh-TW/board/', 'en')).toBe('/en/board/');
    expect(localePath('/en/jars/', 'zh-TW')).toBe('/zh-TW/jars/');
    expect(localePath('/zh-TW/styleguide/', 'en')).toBe('/en/styleguide/');
  });

  it('handles the locale home page', () => {
    expect(localePath('/zh-TW/', 'en')).toBe('/en/');
    expect(localePath('/en', 'zh-TW')).toBe('/zh-TW/');
  });

  it('leaves a deeper path intact', () => {
    expect(localePath('/zh-TW/jars/abc/', 'en')).toBe('/en/jars/abc/');
  });

  it('adds a locale to a path that has none', () => {
    expect(localePath('/', 'en')).toBe('/en/');
    expect(localePath('/board/', 'en')).toBe('/en/board/');
  });

  it('is its own inverse', () => {
    expect(localePath(localePath('/zh-TW/board/', 'en'), 'zh-TW')).toBe('/zh-TW/board/');
  });
});
