'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { buttonClasses } from '@/components/ui';
import { CYCLE_LENGTH_DAYS, dayOfCycle } from '@/core/cycle';
import { usePractice } from './provider';

/**
 * The card at the top of the home page for someone who has already started.
 *
 * It renders nothing until storage has been read, and nothing at all for a
 * first-time reader: the home page's own opening has to stand on its own for
 * them, and a card that flashes in and out is worse than no card.
 */
export function ResumeCard({ locale }: { locale: string }) {
  const t = useTranslations('home');
  const practice = usePractice();

  if (!practice.ready || !practice.current) return null;

  const day = dayOfCycle(practice.current.startDate, practice.today) ?? CYCLE_LENGTH_DAYS;

  return (
    <section className="border-terracotta/40 bg-terracotta/10 flex flex-col gap-3 rounded-2xl border p-5">
      <h2 className="text-lg font-bold">{t('resumeTitle')}</h2>
      <p className="font-numeric text-sm tabular-nums">
        {t('resumeBody', { day, marbles: practice.marbles.length })}
      </p>
      <Link href={`/${locale}/today/`} className={buttonClasses('primary', 'self-start')}>
        {t('resumeAction')}
      </Link>
    </section>
  );
}
