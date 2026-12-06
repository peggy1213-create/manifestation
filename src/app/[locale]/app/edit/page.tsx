import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BuilderScreen } from '@/components/app/builder-screen';
import { isLocale } from '@/i18n/routing';

/** 改一下 — the same builder, opened on an existing 顯化 (`?id=`). */
export default async function EditManifestation({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('builder');

  // `?id=` is read in the browser, so the prerendered page is the waiting line.
  return (
    <Suspense fallback={<p className="text-ink/70 text-sm">{t('loading')}</p>}>
      <BuilderScreen />
    </Suspense>
  );
}
