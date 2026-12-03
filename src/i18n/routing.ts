/** Both locales are first-class: neither is a translation of the other. */
export const locales = ['zh-TW', 'en'] as const;

export type Locale = (typeof locales)[number];

/** Used when a visitor's browser asks for a language we do not have. */
export const defaultLocale: Locale = 'zh-TW';

/** Each language named in itself, for the switcher. */
export const localeNames: Record<Locale, string> = {
  'zh-TW': '繁體中文',
  en: 'English',
};

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (locales as readonly string[]).includes(value);
}

/**
 * Picks a locale from what a browser reports, e.g. ['zh-TW', 'zh', 'en-US'].
 * Matches the exact tag first, then the language part, so `zh-Hant` and
 * `en-GB` land somewhere sensible rather than on the default.
 */
export function matchLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    if (isLocale(tag)) return tag;
    const language = tag.split('-')[0]?.toLowerCase();
    if (language === 'zh') return 'zh-TW';
    if (language === 'en') return 'en';
  }
  return defaultLocale;
}

/**
 * The same page in another locale: `/zh-TW/board/` -> `/en/board/`.
 *
 * The switcher used to send every reader to the locale's home page, which lost
 * their place as soon as they were anywhere but the first page. Trailing
 * slashes are on (`trailingSlash: true` in next.config.ts), so the result
 * carries one.
 */
export function localePath(pathname: string, locale: Locale): string {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0 && isLocale(segments[0])) segments[0] = locale;
  else segments.unshift(locale);
  return `/${segments.join('/')}/`;
}
