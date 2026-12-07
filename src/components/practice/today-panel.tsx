'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button, EmptyState, buttonClasses } from '@/components/ui';
import { CYCLE_LENGTH_DAYS, buildCycle, dayOfCycle, footprintCount } from '@/core/cycle';
import { jarStateFor, recordedDates } from '@/core/jar';
import { FootprintPath, MarbleLegend } from './footprint-path';
import { Jar } from './jar';
import { PracticeCard } from './practice-card';
import { usePractice } from './provider';
import { RecordSheet } from './record-sheet';
import { Rehearsal } from './rehearsal';

/** 今天 — the page someone opens most days. */
export function TodayPanel({ locale }: { locale: string }) {
  const t = useTranslations('today');
  const tKinds = useTranslations('record');
  const tWoop = useTranslations('woop');
  const practice = usePractice();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [rehearsing, setRehearsing] = useState(false);

  const { current, marbles, today } = practice;

  const cycle = useMemo(
    () => (current ? buildCycle(current.startDate, today, recordedDates(marbles)) : []),
    [current, today, marbles],
  );

  if (!practice.ready) {
    return <p aria-busy="true" className="text-ink/70">{t('loading')}</p>;
  }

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

  const day = dayOfCycle(current.startDate, today);
  const footprints = footprintCount(cycle);
  const jar = jarStateFor(marbles.length);
  // Only the marbles of the jar being filled now go in the drawing.
  const inJar = marbles.slice(jar.filled * jar.capacity).map((marble) => marble.kind);
  const ifThen = tWoop('ifThen', { cue: current.woop.plan.cue, action: current.woop.plan.action });
  const kindLabels = {
    step: tKinds('kind.step.label'),
    rehearsal: tKinds('kind.rehearsal.label'),
    adjust: tKinds('kind.adjust.label'),
  };

  return (
    <div className="flex flex-col gap-6">
      <PracticeCard
        woop={current.woop}
        planLabel={t('planLabel')}
        obstacleLabel={t('obstacleLabel')}
        ifThen={ifThen}
      />

      <div className="flex flex-col gap-3">
        <Button block onClick={() => setSheetOpen(true)}>
          {practice.todayKinds.length > 0 ? t('recordAgain') : t('record')}
        </Button>
        {practice.todayKinds.length > 0 ? (
          <p className="text-ink/80 text-sm">
            {t('recordedToday', {
              kinds: practice.todayKinds
                .map((kind) => kindLabels[kind])
                .sort()
                .join('、'),
            })}
          </p>
        ) : (
          <p className="text-ink/70 text-sm">{t('recordHint')}</p>
        )}
      </div>

      {rehearsing ? (
        <Rehearsal
          woop={current.woop}
          soundOn={practice.settings.soundOn}
          finished={practice.todayKinds.includes('rehearsal')}
          onFinished={() => {
            if (!practice.todayKinds.includes('rehearsal')) {
              void practice.toggleMarble('rehearsal');
            }
          }}
        />
      ) : (
        <Button variant="secondary" block onClick={() => setRehearsing(true)}>
          {t('rehearse')}
        </Button>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold">{t('pathTitle')}</h2>
          <p className="font-numeric text-ink/70 text-sm tabular-nums">
            {day === null
              ? t('pathPast', { total: CYCLE_LENGTH_DAYS })
              : t('pathDay', { day, total: CYCLE_LENGTH_DAYS })}
          </p>
        </div>
        <FootprintPath
          cycle={cycle}
          label={t('pathLabel', { footprints, total: CYCLE_LENGTH_DAYS })}
        />
        <p className="text-ink/70 text-sm">{t('pathNote', { footprints })}</p>
      </section>

      <section className="border-kraft/50 flex items-center gap-4 rounded-2xl border p-5">
        <Jar
          kinds={inJar}
          label={t('jarLabel', { marbles: jar.inCurrentJar, capacity: jar.capacity })}
          className="h-28 w-auto shrink-0"
        />
        <div className="flex flex-col gap-2">
          <p className="font-bold">
            {t('jarCount', { marbles: jar.inCurrentJar, capacity: jar.capacity })}
          </p>
          <MarbleLegend labels={kindLabels} />
          <Link
            href={`/${locale}/jars/`}
            className="text-terracotta-strong inline-flex min-h-11 items-center text-sm underline"
          >
            {t('toShelf')}
          </Link>
        </div>
      </section>

      <RecordSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        locale={locale}
        initialKinds={practice.todayKinds}
        initialNote={practice.todayNote}
        onSave={(kinds, note) => practice.recordToday(kinds, note)}
      />
    </div>
  );
}
