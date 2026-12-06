import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Rehearsal } from '@/components/rehearsal/rehearsal';
import { LOCAL_MANIFESTATION_IDS, isLocalManifestationId } from '@/core/local-ids';
import { isLocale } from '@/i18n/routing';

/**
 * 三分鐘演練 for one 顯化.
 *
 * The static export writes one page per id in the local pool — see
 * src/core/local-ids.ts for why there is a pool at all. Nothing about the 顯化
 * itself is prerendered: it lives in this browser's storage, so the page is a
 * shell around a client component.
 */
export function generateStaticParams() {
  return LOCAL_MANIFESTATION_IDS.map((id) => ({ id }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'rehearse' });
  return { title: t('title') };
}

export default async function RehearsePage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !isLocalManifestationId(id)) notFound();
  setRequestLocale(locale);

  return <Rehearsal id={id} locale={locale} />;
}
