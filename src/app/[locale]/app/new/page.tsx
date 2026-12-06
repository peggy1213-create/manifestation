import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { WoopForm } from '@/components/woop-form';
import { isLocale } from '@/i18n/routing';

/**
 * 寫下一個顯化. A static page around a client form: what it writes goes into
 * this browser's own storage, so there is nothing to render ahead of time.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'write' });
  return { title: t('title') };
}

export default async function WritePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  return <WoopForm locale={locale} />;
}
