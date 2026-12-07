import { getTranslations, setRequestLocale } from 'next-intl/server';
import { WoopForm } from '@/components/practice/woop-form';
import { isLocale } from '@/i18n/routing';

/** Writing a 顯化: 願望 → 結果 → 障礙 → 計畫. */
export default async function New({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('woop');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>
      <WoopForm locale={locale} />
    </div>
  );
}
