import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Button, EmptyState, GraphPaper } from '@/components/ui';
import { isLocale } from '@/i18n/routing';

/** 顯化板 — process first: the repeatable steps get the space. */
export default async function Board({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('board');
  const tApp = await getTranslations('app');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      <GraphPaper className="border-kraft/40 rounded-2xl border p-4">
        <EmptyState
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={<Button disabled>{t('emptyAction')}</Button>}
          note={tApp('notReady')}
        />
      </GraphPaper>
    </div>
  );
}
