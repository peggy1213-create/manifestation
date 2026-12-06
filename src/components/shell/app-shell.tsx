import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { LanguageSwitcher } from '@/components/language-switcher';
import type { Locale } from '@/i18n/routing';
import { BottomTabs, type Tab } from './bottom-tabs';

/**
 * One phone-first column, the same on a 1280px screen: this is a notebook, and
 * a notebook does not get wider when the desk does. The tab bar is fixed to the
 * bottom edge, so the column reserves room for it rather than scrolling under
 * it for good.
 */
export async function AppShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const t = await getTranslations('nav');
  const footer = await getTranslations('footer');
  const app = await getTranslations('app');

  const tabs: readonly Tab[] = [
    { href: `/${locale}/`, label: t('today') },
    { href: `/${locale}/board/`, label: t('board') },
    { href: `/${locale}/jars/`, label: t('jars') },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-4 px-5 pt-5">
        <span className="text-terracotta text-lg font-bold">{app('name')}</span>
        <LanguageSwitcher current={locale} />
      </header>

      <main className="mx-auto w-full max-w-xl grow px-5 pt-6 pb-10">{children}</main>

      {/* The two standing promises of the product, on every page: this is not
          therapy, and nothing written here leaves the device. */}
      <footer className="mx-auto w-full max-w-xl px-5 pb-28">
        <p className="border-kraft/50 text-ink/70 border-t pt-4 text-sm">{footer('practice')}</p>
        <p className="text-ink/70 text-sm">{footer('privacy')}</p>
        {/* Settings is quiet on purpose: the sound, and the backup reminder.
            Nobody opens this app to go there, so it does not take a tab. */}
        <Link
          href={`/${locale}/settings/`}
          className="text-terracotta-strong mt-2 inline-block text-sm underline"
        >
          {t('settings')}
        </Link>
      </footer>

      <BottomTabs tabs={tabs} label={t('label')} locale={locale} />
    </div>
  );
}
