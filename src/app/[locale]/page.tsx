import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Button, EmptyState } from '@/components/ui';
import { RitualSheet } from '@/components/ritual-sheet';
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

      {/* The ritual is the one part that works without a 顯化 written down:
          a card can be drawn and done on its own. */}
      <RitualSheet locale={isLocale(locale) ? locale : defaultLocale} />

      <EmptyState
        title={t('emptyTitle')}
        body={t('emptyBody')}
        action={<Button disabled>{t('emptyAction')}</Button>}
        note={tApp('notReady')}
      />
    </div>
  );
}
