import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ShelfScreen } from '@/components/shelf-screen';
import { isLocale } from '@/i18n/routing';

/** 罐子架 — one jar per 顯化, and every jar it has already filled. */
export default async function Jars({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  return <ShelfScreen locale={locale} />;
}
