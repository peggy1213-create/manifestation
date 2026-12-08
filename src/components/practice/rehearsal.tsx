'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui';
import type { Woop } from '@/core/woop';
import { playChime } from './chime';

/**
 * 三分鐘排練 — the guided session.
 *
 * Five stretches, 180 seconds in all, and the shape of them is the point:
 * the outcome gets 45 seconds and the process gets 100. Rehearsing the steps
 * is what changed behaviour in Pham & Taylor (1999); rehearsing the finish
 * line on its own is the part that quietly spends your motivation. So the
 * outcome is in here — it is half of mental contrasting — but it is never the
 * longest stretch, and the obstacle always follows it.
 */
interface Stretch {
  key: 'wish' | 'outcome' | 'obstacle' | 'plan' | 'step';
  seconds: number;
  /** The person's own words for this stretch, where there are any. */
  own?: (woop: Woop) => string;
}

const stretches = [
  { key: 'wish', seconds: 15, own: (woop) => woop.wish },
  { key: 'outcome', seconds: 45, own: (woop) => woop.outcome },
  { key: 'obstacle', seconds: 40, own: (woop) => woop.obstacle },
  { key: 'plan', seconds: 60, own: (woop) => woop.plan.action },
  { key: 'step', seconds: 20, own: (woop) => woop.plan.cue },
  // A tuple, so the five indices below are known to be in range rather than
  // checked for undefined at every use.
] as const satisfies readonly Stretch[];

export const REHEARSAL_SECONDS = stretches.reduce((total, step) => total + step.seconds, 0);

export function Rehearsal({
  woop,
  soundOn,
  onFinished,
  finished,
}: {
  woop: Woop;
  soundOn: boolean;
  /** Called once the last stretch ends, so the page can offer the marble. */
  onFinished: () => void;
  /** True once a 排練 marble is already in today's jar. */
  finished: boolean;
}) {
  const t = useTranslations('rehearsal');
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState<number>(stretches[0].seconds);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const announced = useRef(false);

  const stretch = stretches[index] ?? stretches[0];

  const advance = useCallback(() => {
    const next = stretches[index + 1];
    if (next) {
      setIndex(index + 1);
      setRemaining(next.seconds);
      if (soundOn) playChime('step');
    } else {
      setRunning(false);
      setDone(true);
      if (soundOn) playChime('end');
    }
  }, [index, soundOn]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemaining((seconds) => {
        if (seconds > 1) return seconds - 1;
        // Clearing inside the tick, so advancing never races the next one.
        window.clearInterval(timer);
        advance();
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, advance]);

  useEffect(() => {
    if (done && !announced.current) {
      announced.current = true;
      onFinished();
    }
  }, [done, onFinished]);

  const elapsed = useMemo(
    () =>
      stretches.slice(0, index).reduce((total, step) => total + step.seconds, 0) +
      (stretch.seconds - remaining),
    [index, remaining, stretch.seconds],
  );

  function restart() {
    announced.current = false;
    setDone(false);
    setIndex(0);
    setRemaining(stretches[0].seconds);
    setRunning(true);
  }

  if (done) {
    return (
      <div className="border-kraft/50 bg-paper-2 flex flex-col gap-3 rounded-2xl border p-5">
        <h2 className="text-lg font-bold">{t('doneTitle')}</h2>
        <p className="text-ink/80 text-sm">{finished ? t('doneRecorded') : t('doneBody')}</p>
        <Button variant="secondary" onClick={restart}>
          {t('again')}
        </Button>
      </div>
    );
  }

  return (
    <div className="border-kraft/50 bg-paper-2 flex flex-col gap-4 rounded-2xl border p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">{t(`${stretch.key}.title`)}</h2>
        <p className="font-numeric text-ink/70 text-sm tabular-nums">
          {format(remaining)} / {format(REHEARSAL_SECONDS - elapsed)}
        </p>
      </div>

      {/* The prompt, then the person's own words for it underneath: the
          rehearsal is of their plan, not of ours. */}
      <p className="leading-relaxed">{t(`${stretch.key}.prompt`)}</p>
      {stretch.own ? (
        <p className="border-kraft/60 notebook-margin ps-4 text-lg leading-snug font-bold">
          {stretch.own(woop)}
        </p>
      ) : null}

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={REHEARSAL_SECONDS}
        aria-valuenow={elapsed}
        aria-label={t('progress')}
        className="bg-kraft/30 h-1.5 overflow-hidden rounded-full"
      >
        <span
          aria-hidden
          className="bg-terracotta block h-full rounded-full transition-[width] duration-1000 ease-linear"
          style={{ width: `${(elapsed / REHEARSAL_SECONDS) * 100}%` }}
        />
      </div>

      {/* Announced separately from the countdown, which would otherwise read
          every single second out loud. */}
      <p aria-live="polite" className="sr-only">
        {t('stepOf', { step: index + 1, total: stretches.length })}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setRunning(!running)}>{running ? t('pause') : t('start')}</Button>
        <Button variant="secondary" onClick={advance}>
          {index + 1 < stretches.length ? t('next') : t('finish')}
        </Button>
      </div>
    </div>
  );
}

function format(seconds: number): string {
  const safe = Math.max(0, seconds);
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}
