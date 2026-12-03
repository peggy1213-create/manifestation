import Link from 'next/link';
import { defaultLocale, localeNames, locales } from '@/i18n/routing';

/**
 * Served for any unknown path. It sits outside `[locale]`, so it cannot know
 * the visitor's language and stays bilingual and plain.
 */
export default function NotFound() {
  return (
    <html lang={defaultLocale}>
      <body>
        <main>
          <h1>找不到這個頁面 · Page not found</h1>
          <ul>
            {locales.map((locale) => (
              <li key={locale}>
                <Link href={`/${locale}/`} hrefLang={locale}>
                  {localeNames[locale]}
                </Link>
              </li>
            ))}
          </ul>
        </main>
      </body>
    </html>
  );
}
