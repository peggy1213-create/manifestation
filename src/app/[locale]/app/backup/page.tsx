import { setRequestLocale } from 'next-intl/server';
import { Backup } from '@/components/app/backup';
import { isLocale } from '@/i18n/routing';

/** 備份 — write a copy out, or read one back in. */
export default async function BackupPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);

  return <Backup />;
}
