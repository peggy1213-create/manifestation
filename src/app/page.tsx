import Link from 'next/link';
import { defaultLocale, localeNames, locales } from '@/i18n/routing';

/**
 * `/` is not a locale. With `output: 'export'` there is no server to read
 * Accept-Language, so the choice is made in the browser: the script below
 * sends a visitor to the tree matching their language, a meta refresh covers
 * browsers with JavaScript off, and the links cover everything else.
 *
 * The matching here mirrors `matchLocale` in src/i18n/routing.ts, which is
 * unit tested; keep the two in step.
 */
const redirect = `(function () {
  var want = navigator.languages || [navigator.language || ''];
  var target = '${defaultLocale}';
  for (var i = 0; i < want.length; i++) {
    var tag = String(want[i]);
    if (${JSON.stringify(locales)}.indexOf(tag) !== -1) { target = tag; break; }
    var lang = tag.split('-')[0].toLowerCase();
    if (lang === 'zh') { target = 'zh-TW'; break; }
    if (lang === 'en') { target = 'en'; break; }
  }
  location.replace('/' + target + '/');
})();`;

export default function LocaleRedirect() {
  return (
    <html lang={defaultLocale}>
      <head>
        <meta httpEquiv="refresh" content={`0; url=/${defaultLocale}/`} />
        <script dangerouslySetInnerHTML={{ __html: redirect }} />
      </head>
      <body>
        <main>
          <h1>顯化 · Clear Path</h1>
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
