'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { EmptyState, buttonClasses } from '@/components/ui';
import { jarStateFor, weeksSinceStart } from '@/core/jar';
import { MarbleLegend } from './footprint-path';
import { Jar, ShelfJar } from './jar';
import { usePractice } from './provider';
import { ShareJar } from './share-jar';
import { ShareProgress } from './share-progress';

/** 罐子架 — the jar being filled now, the ones already filled, and sharing. */
export function ShelfPanel({ locale }: { locale: string }) {
  const t = useTranslations('jars');
  const tKinds = useTranslations('record');
  const practice = usePractice();

  if (!practice.ready) {
    return <p aria-busy="true" className="text-ink/70">{t('loading')}</p>;
  }

  const current = practice.current;
  if (!current) {
    return (
      <EmptyState
        title={t('emptyTitle')}
        body={t('emptyBody')}
        action={
          <Link href={`/${locale}/new/`} className={buttonClasses()}>
            {t('emptyAction')}
          </Link>
        }
      />
    );
  }

  const marbles = practice.marbles;
  const jar = jarStateFor(marbles.length);
  const inJar = marbles.slice(jar.filled * jar.capacity).map((marble) => marble.kind);
  const weeks = weeksSinceStart(current.startDate, practice.today);
  const weekLine = t('weekLine', { weeks });
  const kindLabels = {
    step: tKinds('kind.step.label'),
    rehearsal: tKinds('kind.rehearsal.label'),
    adjust: tKinds('kind.adjust.label'),
  };

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col items-center gap-4">
        <Jar
          kinds={inJar}
          label={t('jarLabel', { marbles: jar.inCurrentJar, capacity: jar.capacity })}
          className="h-56 w-auto"
        />
        <p className="font-numeric text-lg font-bold tabular-nums">
          {t('jarCount', { marbles: jar.inCurrentJar, capacity: jar.capacity })}
        </p>
        <p className="text-ink/70 text-sm">{weekLine}</p>
        <MarbleLegend labels={kindLabels} />
      </section>

      {jar.filled > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{t('filledTitle', { filled: jar.filled })}</h2>
          <ul className="border-kraft/50 flex flex-wrap items-end gap-3 border-b pb-3">
            {Array.from({ length: jar.filled }, (_, index) => (
              <li key={index}>
                <ShelfJar
                  label={t('filledJarLabel', { index: index + 1, capacity: jar.capacity })}
                  className="h-20 w-auto"
                />
              </li>
            ))}
          </ul>
          <p className="text-ink/70 text-sm">{t('filledNote')}</p>
        </section>
      ) : (
        <p className="text-ink/70 text-sm">{t('firstJarNote', { capacity: jar.capacity })}</p>
      )}

      <section className="border-kraft/50 flex flex-col gap-4 rounded-2xl border p-5">
        <h2 className="text-lg font-bold">{t('shareJarTitle')}</h2>
        <ShareJar
          kinds={inJar}
          jar={jar}
          wish={current.woop.wish}
          weekLine={weekLine}
          fileName={`clear-path-jar-${practice.today}.png`}
        />
      </section>

      <section className="border-kraft/50 flex flex-col gap-4 rounded-2xl border p-5">
        <h2 className="text-lg font-bold">{t('shareProgressTitle')}</h2>
        <ShareProgress startDate={current.startDate} today={practice.today} marbles={marbles} />
      </section>

      {practice.all.length > 1 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{t('earlierTitle')}</h2>
          <ul className="flex flex-col gap-3">
            {practice.all.slice(1).map((record) => {
              const earlier = jarStateFor(practice.marblesOf(record.id).length);
              return (
                <li
                  key={record.id}
                  className="border-kraft/50 flex items-center gap-3 rounded-2xl border p-4"
                >
                  <ShelfJar label={t('earlierJarLabel')} className="h-16 w-auto shrink-0" />
                  <div>
                    <p className="font-bold">{record.woop.wish}</p>
                    <p className="font-numeric text-ink/70 text-sm tabular-nums">
                      {t('earlierCount', { marbles: earlier.total, filled: earlier.filled })}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
