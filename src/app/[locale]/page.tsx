import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { TodayPanel } from '@/components/today-panel';
import { buttonClasses, EmptyState } from '@/components/ui';
import { defaultLocale, isLocale } from '@/i18n/routing';

/** 今天 — the page someone opens most days. */
export default async function Today({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('today');
  const here = isLocale(locale) ? locale : defaultLocale;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      {/* What is on this device can only be read in the browser, so the empty
          state is what the prerender shows and the panel takes over after. */}
      <TodayPanel
        locale={here}
        empty={
          <EmptyState
            title={t('emptyTitle')}
            body={t('emptyBody')}
            action={
              <Link href={`/${here}/app/new/`} className={buttonClasses()}>
                {t('emptyAction')}
              </Link>
            }
          />
        }
      />
    </div>
  );
}
