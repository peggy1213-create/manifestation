import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BoardPanel } from '@/components/practice/board-panel';
import { isLocale } from '@/i18n/routing';

/** 顯化板 — process first: the repeatable steps get the space. */
export default async function Board({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('board');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>
      <BoardPanel locale={locale} />
    </div>
  );
}
