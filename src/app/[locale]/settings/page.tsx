import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SettingsPanel } from '@/components/practice/settings-panel';
import { isLocale } from '@/i18n/routing';

/** 設定 — sound, backup, restore, and deleting everything. */
export default async function Settings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('settings');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>
      <SettingsPanel />
    </div>
  );
}
