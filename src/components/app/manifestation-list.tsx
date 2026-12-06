'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Jar } from '@/components/jar';
import { BottomSheet, Button, buttonClasses, ChipTag, EmptyState } from '@/components/ui';
import { useToday } from '@/components/viewer-time-zone';
import { dayOfCycle } from '@/core/cycle';
import { parseSteps } from '@/core/steps';
import { useClearPath } from '@/storage/use-clear-path';
import type { Manifestation } from '@/storage/types';
import { Explainer } from './explainer';
import { appPaths } from './paths';

/** 我的顯化 — the shelf. Everything someone has written down on this device. */
export function ManifestationList() {
  const t = useTranslations('list');
  const tRelease = useTranslations('release');
  const locale = useLocale();
  const today = useToday();
  const { ready, records, footprints, release, pickUpAgain } = useClearPath();
  const [releasing, setReleasing] = useState<Manifestation | null>(null);

  const walking = records.filter((record) => record.status !== 'released');
  const released = records.filter((record) => record.status === 'released');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      <Explainer />

      {!ready ? (
        <p className="text-ink/70 text-sm">{t('loading')}</p>
      ) : records.length === 0 ? (
        <EmptyState
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={
            <Link href={appPaths.create(locale)} className={buttonClasses()}>
              {t('new')}
            </Link>
          }
        />
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {walking.map((record) => (
              <li key={record.id}>
                <Row
                  record={record}
                  footprints={footprints[record.id] ?? 0}
                  today={today}
                  onRelease={() => setReleasing(record)}
                />
              </li>
            ))}
          </ul>

          <Link href={appPaths.create(locale)} className={buttonClasses('primary', 'w-full')}>
            {t('new')}
          </Link>

          {released.length > 0 ? (
            <section aria-labelledby="released-heading" className="flex flex-col gap-3">
              <h2 id="released-heading" className="text-ink/70 text-sm font-bold">
                {t('releasedHeading')}
              </h2>
              <ul className="flex flex-col gap-3">
                {released.map((record) => (
                  <li key={record.id}>
                    <Row
                      record={record}
                      footprints={footprints[record.id] ?? 0}
                      today={today}
                      onPickUpAgain={() => void pickUpAgain(record)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}

      {/* 放下 is a decision, not a slip of the thumb, so it is asked once — and
          the asking says what it means, which is not that anything failed. */}
      <BottomSheet
        open={releasing !== null}
        onClose={() => setReleasing(null)}
        title={tRelease('title')}
        footer={
          <>
            <Button
              onClick={() => {
                if (releasing) void release(releasing);
                setReleasing(null);
              }}
            >
              {tRelease('confirm')}
            </Button>
            <Button variant="secondary" onClick={() => setReleasing(null)}>
              {tRelease('cancel')}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed">{tRelease('body')}</p>
      </BottomSheet>
    </div>
  );
}

function Row({
  record,
  footprints,
  today,
  onRelease,
  onPickUpAgain,
}: {
  record: Manifestation;
  footprints: number;
  today: string;
  onRelease?: () => void;
  onPickUpAgain?: () => void;
}) {
  const t = useTranslations('list');
  const tRelease = useTranslations('release');
  const locale = useLocale();
  const releasedRow = record.status === 'released';
  const wish = record.woop.wish.trim();
  const steps = parseSteps(record.steps).length;
  const day = record.startDate ? dayOfCycle(record.startDate, today) : null;

  return (
    <article className="bg-paper-2 border-kraft/50 flex gap-4 rounded-2xl border p-4">
      <Jar
        footprints={footprints}
        label={t('jarLabel', { count: footprints })}
        quiet={releasedRow}
      />

      <div className="min-w-0 grow">
        <h3 className="leading-snug font-bold">
          {wish || <span className="text-ink/70 font-normal italic">{t('untitled')}</span>}
        </h3>

        {/* No separator between these: the row wraps at 375px, and a dot left
            dangling at the end of a line is worse than none. */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
          <ChipTag>{t(`status.${record.status}`)}</ChipTag>
          <span className="text-ink/70 font-numeric text-sm tabular-nums">
            {day === null ? t('beforeStart', { date: record.startDate }) : t('day', { day })}
          </span>
          <span className="text-ink/70 font-numeric text-sm tabular-nums">
            {t('footprints', { count: footprints })}
          </span>
        </div>

        <p className="text-ink/70 mt-1 text-sm">
          {steps > 0 ? t('stepCount', { count: steps }) : t('noSteps')}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link
            href={appPaths.edit(locale, record.id)}
            className="text-terracotta-strong inline-flex min-h-11 items-center underline"
          >
            {t('edit')}
          </Link>
          {onRelease ? (
            <Button variant="ghost" className="px-0" onClick={onRelease}>
              {tRelease('open')}
            </Button>
          ) : null}
          {onPickUpAgain ? (
            <Button variant="ghost" className="px-0" onClick={onPickUpAgain}>
              {t('pickUpAgain')}
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
