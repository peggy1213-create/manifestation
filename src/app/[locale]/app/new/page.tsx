import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BuilderScreen } from '@/components/app/builder-screen';
import { isLocale } from '@/i18n/routing';

/** 寫下一個顯化 — the builder, from the first question. */
export default async function NewManifestation({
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
