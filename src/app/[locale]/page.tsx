import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { TodayScreen } from '@/components/today-screen';
import { isLocale } from '@/i18n/routing';

/** 今天 — the page someone opens most days. */
export default async function Today({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  return <TodayScreen locale={locale} />;
}
