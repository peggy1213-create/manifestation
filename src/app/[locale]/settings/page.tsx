import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { SettingsScreen } from '@/components/settings-screen';
import { isLocale } from '@/i18n/routing';

/** Settings: the clink, and the backup file. */
export default async function Settings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  return <SettingsScreen />;
}
