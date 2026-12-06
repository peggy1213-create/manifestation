import { setRequestLocale } from 'next-intl/server';
import { ManifestationList } from '@/components/app/manifestation-list';
import { isLocale } from '@/i18n/routing';

/** 我的顯化 — the list of everything written down on this device. */
export default async function MyManifestations({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);

  return <ManifestationList />;
}
