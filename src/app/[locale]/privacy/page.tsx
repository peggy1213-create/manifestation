import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Highlight } from '@/components/ui';
import { isLocale } from '@/i18n/routing';

/**
 * 隱私 — what is stored, where it is, and how to get it out or get rid of it.
 *
 * Written as plain prose rather than a policy, and specific enough to be
 * checkable: it names localStorage, it names what is never sent, and it says
 * in as many words that there is no copy anywhere else. Every claim on this
 * page is one the code has to keep true.
 */
const sections = [
  'stored',
  'where',
  'notSent',
  'share',
  'safety',
  'backup',
  'delete',
] as const;

export default async function Privacy({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('privacy');

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="mt-2 text-lg">
          <Highlight>{t('lead')}</Highlight>
        </p>
      </div>

      {sections.map((section) => (
        <section key={section} className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">{t(`${section}Title`)}</h2>
          <p className="leading-relaxed">{t(`${section}Body`)}</p>
          {section === 'where' ? (
            <p className="text-ink/70 text-sm">{t('whereNote')}</p>
          ) : null}
        </section>
      ))}

      <Link
        href={`/${locale}/settings/`}
        className="text-terracotta-strong inline-flex min-h-11 items-center underline"
      >
        {t('toSettings')}
      </Link>
    </div>
  );
}
