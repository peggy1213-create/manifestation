import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buttonClasses, GraphPaper, Highlight } from '@/components/ui';
import { CURRENT_MANIFESTATION_ID } from '@/core/board';
import { isLocale } from '@/i18n/routing';

/**
 * The 顯化板 tab: the way in to the board of the 顯化 being worked on.
 *
 * It says nothing about what is on the board. This page is prerendered and the
 * board lives in the reader's own browser (CLAUDE.md, "MVP shape"), so a line
 * here about an empty board would be a guess — and the wrong guess reads as
 * having lost their work.
 */
export default async function Board({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('board');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      <GraphPaper className="border-kraft/40 flex flex-col items-center gap-4 rounded-2xl border px-6 py-10 text-center">
        <p className="leading-relaxed">
          {t.rich('zones.processLead', { mark: (chunks) => <Highlight>{chunks}</Highlight> })}
        </p>
        <Link
          href={`/${locale}/app/${CURRENT_MANIFESTATION_ID}/board/`}
          className={buttonClasses()}
        >
          {t('open')}
        </Link>
      </GraphPaper>
    </div>
  );
}
