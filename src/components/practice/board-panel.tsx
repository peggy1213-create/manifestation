'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { EmptyState, GraphPaper, Highlight, Tile, buttonClasses } from '@/components/ui';
import { usePractice } from './provider';

/**
 * 顯化板 — the board, built from what the person wrote.
 *
 * Three tiles for the steps, one for the outcome, in that proportion and in
 * that order. A vision board that is mostly the finish line is the thing the
 * research actually warns about (Oettingen & Mayer, 2002), so the outcome tile
 * is single, quieter, and sits after the obstacle rather than at the top.
 */
export function BoardPanel({ locale }: { locale: string }) {
  const t = useTranslations('board');
  const practice = usePractice();

  if (!practice.ready) {
    return <p aria-busy="true" className="text-ink/70">{t('loading')}</p>;
  }

  const current = practice.current;
  if (!current) {
    return (
      <GraphPaper className="border-kraft/40 rounded-2xl border p-4">
        <EmptyState
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={
            <Link href={`/${locale}/new/`} className={buttonClasses()}>
              {t('emptyAction')}
            </Link>
          }
        />
      </GraphPaper>
    );
  }

  const { wish, outcome, obstacle, plan } = current.woop;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="text-ink/70 text-sm font-bold">{t('wishLabel')}</h2>
        <p className="text-xl leading-snug font-bold">{wish}</p>
      </section>

      <GraphPaper className="border-kraft/40 flex flex-col gap-4 rounded-2xl border p-4">
        <p className="text-sm">
          {/* The swipe covers the marked phrase only: a highlighter drawn over
              a whole sentence has highlighted nothing. */}
          {t.rich('processNote', {
            mark: (chunks) => <Highlight>{chunks}</Highlight>,
          })}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <Tile index={1} label={plan.cue} caption={t('cueCaption')} />
          <Tile index={2} label={plan.action} caption={t('actionCaption')} />
          <Tile index={3} label={t('footprintTile')} caption={t('footprintCaption')} />
        </div>

        <section className="border-kraft/50 bg-paper-2 rounded-2xl border p-4">
          <h3 className="text-sm font-bold">{t('obstacleLabel')}</h3>
          <p className="mt-1 text-sm">{obstacle}</p>
        </section>

        {/* One picture of how it turns out. One. */}
        <Tile tone="outcome" label={outcome} caption={t('outcomeCaption')} />
      </GraphPaper>

      <Link
        href={`/${locale}/today/`}
        className="text-terracotta-strong inline-flex min-h-11 items-center text-sm underline"
      >
        {t('toToday')}
      </Link>
    </div>
  );
}
