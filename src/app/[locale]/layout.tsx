import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { AppShell } from '@/components/shell/app-shell';
import { ViewerTimeZone } from '@/components/viewer-time-zone';
import { isLocale, locales } from '@/i18n/routing';
import '../globals.css';

// Noto Sans TC is self-hosted from public/fonts instead: next/font can fetch
// only its Latin slice, which left every Chinese character to the device's own
// sans. See scripts/fetch-fonts.mjs and src/app/fonts.css.

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

/** Both locale trees are written out at build time; nothing else is valid. */
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'app' });
  return {
    title: t('name'),
    description: t('description'),
    // 加入主畫面 opens the app full screen and gives it longer-lived storage
    // on iOS, which is the closest thing to "my writing stays put" without a
    // server. The manifest is one file for both locales, so it carries both
    // names rather than choosing one.
    manifest: '/manifest.webmanifest',
    icons: {
      icon: [
        { url: '/icons/icon.svg', type: 'image/svg+xml' },
        { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      ],
      apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
    },
    appleWebApp: { capable: true, title: t('name'), statusBarStyle: 'default' },
  };
}

/** Paper, in both themes, so the browser chrome matches the page. */
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF4EA' },
    { media: '(prefers-color-scheme: dark)', color: '#17110C' },
  ],
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  // Required for static rendering: without it the whole tree opts into
  // dynamic rendering and `output: 'export'` fails.
  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    // next/font's variable goes on <html>, not <body>: the font stacks in
    // globals.css are declared on :root, and a custom property resolves against
    // the element it is declared on. On <body> it would be invisible to them.
    <html lang={locale} className={inter.variable}>
      <body className="font-sans antialiased">
        <NextIntlClientProvider messages={messages}>
          <ViewerTimeZone locale={locale}>
            <AppShell locale={locale}>{children}</AppShell>
          </ViewerTimeZone>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
