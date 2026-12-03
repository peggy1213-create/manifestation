'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { localeNames, localePath, locales, type Locale } from '@/i18n/routing';

/**
 * Plain links, one per locale: each points at the same page in the other tree,
 * so switching language on the 顯化板 lands on the 顯化板 and not back at the
 * start. It is a client component only because that needs the current path.
 *
 * It lives in the shell's header: the bottom edge belongs to the tab bar.
 */
export function LanguageSwitcher({ current }: { current: Locale }) {
  const t = useTranslations('language');
  const pathname = usePathname();

  return (
    <nav aria-label={t('label')}>
      <ul className="border-kraft/50 bg-paper-2/80 flex gap-1 rounded-full border p-1">
        {locales.map((locale) => (
          <li key={locale}>
            <Link
              href={localePath(pathname, locale)}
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
