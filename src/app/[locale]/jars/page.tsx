import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ShelfPanel } from '@/components/practice/shelf-panel';
import { JAR_CAPACITY } from '@/core/jar';
import { isLocale } from '@/i18n/routing';

/** 罐子架 — the jar being filled, the ones already filled, and sharing. */
export default async function Jars({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('jars');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead', { capacity: JAR_CAPACITY })}</p>
      </div>
      <ShelfPanel locale={locale} />
    </div>
  );
}
