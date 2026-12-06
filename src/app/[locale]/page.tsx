import { getTranslations, setRequestLocale } from 'next-intl/server';
import { TodayPanel } from '@/components/today-panel';
import { Button, EmptyState } from '@/components/ui';
import { defaultLocale, isLocale } from '@/i18n/routing';

/** 今天 — the page someone opens most days. */
export default async function Today({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('today');
  const tApp = await getTranslations('app');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      {/* There is no way to write a 顯化 down yet, so most readers see the
          empty state. Once storage holds one, its rehearsal is here. */}
      <TodayPanel
        locale={isLocale(locale) ? locale : defaultLocale}
        empty={
          <EmptyState
            title={t('emptyTitle')}
            body={t('emptyBody')}
            action={<Button disabled>{t('emptyAction')}</Button>}
            note={tApp('notReady')}
          />
        }
      />
    </div>
  );
}
