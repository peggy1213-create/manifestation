import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { appPaths } from '@/components/app/paths';
import { buttonClasses, EmptyState } from '@/components/ui';
import { isLocale } from '@/i18n/routing';

/** 今天 — the page someone opens most days. */
export default async function Today({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('today');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      {/* Today's footprint is not built yet, so the one thing on offer is the
          thing that is: writing a 顯化 down. */}
      <EmptyState
        title={t('emptyTitle')}
        body={t('emptyBody')}
        action={
          <Link href={appPaths.create(locale)} className={buttonClasses()}>
            {t('emptyAction')}
          </Link>
        }
      />
    </div>
  );
}
