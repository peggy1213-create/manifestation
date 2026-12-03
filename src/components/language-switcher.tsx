import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { localeNames, locales, type Locale } from '@/i18n/routing';

/**
 * Plain links, one per locale, so the switcher works without JavaScript and
 * needs no client bundle. Each sits on the matching page of the other tree.
 *
 * It lives in the shell's header: the bottom edge belongs to the tab bar.
 */
export async function LanguageSwitcher({ current }: { current: Locale }) {
  const t = await getTranslations('language');

  return (
    <nav aria-label={t('label')}>
      <ul className="border-kraft/50 bg-paper-2/80 flex gap-1 rounded-full border p-1">
        {locales.map((locale) => (
          <li key={locale}>
            <Link
              href={`/${locale}/`}
              hrefLang={locale}
              aria-current={locale === current ? 'true' : undefined}
              title={t('switchTo', { language: localeNames[locale] })}
              className={`flex min-h-11 items-center justify-center rounded-full px-3 text-sm ${
                locale === current
                  ? 'bg-terracotta-strong text-on-accent font-bold'
                  : 'text-ink/70 hover:text-ink'
              }`}
            >
              {localeNames[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
