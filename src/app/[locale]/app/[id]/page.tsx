import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { MainScreen } from '@/components/jar/main-screen';
import { isSlot, slots } from '@/core/slots';
import { isLocale, locales } from '@/i18n/routing';

/**
 * The main screen: one 顯化, one jar.
 *
 * Every page has to exist as a file (`output: 'export'`), so the ids are the
 * fixed pool in src/core/slots.ts and all of them are written out here. The
 * page itself holds no data: what is in the jar is read in the browser.
 */
export function generateStaticParams() {
  return locales.flatMap((locale) => slots.map((id) => ({ locale, id })));
}

export const dynamicParams = false;

export default async function MainScreenPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !isSlot(id)) notFound();
  setRequestLocale(locale);

  return <MainScreen id={id} locale={locale} />;
}
