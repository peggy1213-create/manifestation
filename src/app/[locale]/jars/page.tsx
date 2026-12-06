import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { appPaths } from '@/components/app/paths';
import { buttonClasses, EmptyState } from '@/components/ui';
import { isLocale } from '@/i18n/routing';

/** 罐子架 — one jar per 顯化, holding the footprints behind you. */
export default async function Jars({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('jars');
  const tList = await getTranslations('list');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      {/* The shelf itself lives at /app for now: that is where the jars are. */}
      <EmptyState
        title={t('emptyTitle')}
        body={t('emptyBody')}
        action={
          <Link href={appPaths.list(locale)} className={buttonClasses()}>
            {tList('title')}
          </Link>
        }
      />
    </div>
  );
}
