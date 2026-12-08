import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { PracticeProvider } from '@/components/practice/provider';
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
  return { title: t('name'), description: t('description') };
}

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
            {/* Inside ViewerTimeZone: the practice needs the reader's own
                calendar day to know which day a marble belongs to. */}
            <PracticeProvider>
              <AppShell locale={locale}>{children}</AppShell>
            </PracticeProvider>
          </ViewerTimeZone>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
