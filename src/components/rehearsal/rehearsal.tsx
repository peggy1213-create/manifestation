'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Card, EmptyState, Highlight, Tile } from '@/components/ui';
import { useReducedMotion } from '@/components/use-reduced-motion';
import { useToday } from '@/components/viewer-time-zone';
import { LOCAL_USER_ID } from '@/core/local-ids';
import {
  REHEARSAL_SECONDS,
  REHEARSAL_STEPS,
  advance,
  breathAt,
  elapsedTotal,
  isFinished,
  nextStep,
  previousStep,
  processTileAt,
  rehearsalContent,
  rehearsalStart,
  remainingInStep,
  setPaused,
  type RehearsalState,
  type RehearsalStepId,
} from '@/core/rehearsal';
import type { Locale } from '@/i18n/routing';
import { browserStorage, createLocalStore } from '@/storage/local';
import { dropRehearsalMarble, type MarbleDrop } from '@/storage/marbles';
import { createMemoryStore } from '@/storage/memory';
import type { ClearPathStore, Manifestation } from '@/storage/types';
import { BreathingRing } from './breathing-ring';
import { MarbleJar } from './marble-jar';

/** How often the clock is read. Short enough that the ring moves smoothly. */
const TICK_MS = 100;

type Phase = 'loading' | 'missing' | 'intro' | 'running';

/**
 * The three-minute rehearsal.
 *
 * Everything on the page is the person's own words: this component supplies the
 * pacing and the prompts around them and writes nothing for them. It is one
 * client component because the whole thing is interaction — a clock, four
 * controls and a key handler — and nothing in it can be rendered ahead of time
 * anyway: what it reads comes out of this browser's own storage.
 */
export function Rehearsal({ id, locale }: { id: string; locale: Locale }) {
  const t = useTranslations('rehearse');
  const router = useRouter();
  const today = useToday();
  const reducedMotion = useReducedMotion();

  const [store, setStore] = useState<ClearPathStore | null>(null);
  const [manifestation, setManifestation] = useState<Manifestation | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [state, setState] = useState<RehearsalState>(rehearsalStart);
  const [drop, setDrop] = useState<MarbleDrop | null>(null);

  const stepHeading = useRef<HTMLHeadingElement>(null);
  const finishHeading = useRef<HTMLHeadingElement>(null);

  const over = isFinished(state);
  const home = `/${locale}/`;

  // Storage only exists in the browser, so it is picked up after mount rather
  // than during the prerender.
  useEffect(() => {
    const storage = browserStorage();
    setStore(storage ? createLocalStore(storage) : createMemoryStore());
  }, []);

  useEffect(() => {
    if (!store) return;
    let cancelled = false;
    void store.getManifestation(LOCAL_USER_ID, id).then((record) => {
      if (cancelled) return;
      setManifestation(record);
      setPhase(record ? 'intro' : 'missing');
    });
    return () => {
      cancelled = true;
    };
  }, [store, id]);

  // The clock. Driven by real elapsed time rather than by counting ticks, so a
  // throttled background tab resumes where it should.
  useEffect(() => {
    if (phase !== 'running' || state.paused || over) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - last) / 1000;
      last = now;
      setState((current) => advance(current, delta));
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [phase, state.paused, over]);

  // Keep the screen awake while it runs, where the browser allows it.
  useEffect(() => {
    if (phase !== 'running' || state.paused || over) return;
    let dropped = false;
    let held: { release(): void } | null = null;

    const take = () => {
      void import('./wake-lock').then(({ holdWakeLock }) =>
        holdWakeLock().then((lock) => {
          if (dropped) lock?.release();
          else held = lock;
        }),
      );
    };

    // A wake lock is released whenever the tab is hidden, so it is taken again
    // when the person comes back.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !held) take();
    };

    take();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      dropped = true;
      document.removeEventListener('visibilitychange', onVisible);
      held?.release();
      held = null;
    };
  }, [phase, state.paused, over]);

  const leave = useCallback(() => {
    router.push(home);
  }, [router, home]);

  // Esc leaves, from anywhere on the page and at any point in the three minutes.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      leave();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [leave]);

  // One amber marble, the first time the three minutes are finished today.
  useEffect(() => {
    if (!over || !store || !manifestation || drop) return;
    let cancelled = false;
    void dropRehearsalMarble(store, {
      userId: LOCAL_USER_ID,
      manifestationId: manifestation.id,
      date: today,
    }).then((result) => {
      if (!cancelled) setDrop(result);
    });
    return () => {
      cancelled = true;
    };
  }, [over, store, manifestation, drop, today]);

  // Keyboard and screen-reader users land where the words changed, not back at
  // the top of the page.
  useEffect(() => {
    if (phase === 'running' && !over) stepHeading.current?.focus();
  }, [phase, over, state.index]);

  useEffect(() => {
    if (over) finishHeading.current?.focus();
  }, [over]);

  const content = useMemo(
    () => (manifestation ? rehearsalContent(manifestation.woop, manifestation.board) : null),
    [manifestation],
  );

  if (phase === 'loading') {
    return <p className="text-ink/70">{t('loading')}</p>;
  }

  if (phase === 'missing' || !content || !manifestation) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <EmptyState
          title={t('missing.title')}
          body={t('missing.body')}
          action={
            <Link href={home} className="text-terracotta-strong underline">
              {t('missing.back')}
            </Link>
          }
        />
      </div>
    );
  }

  const ifThen = t('ifThen', { cue: content.plan.cue, action: content.plan.action });

  if (over) {
    const count = drop?.marbles.length ?? 0;
    return (
      <div className="flex flex-col gap-6">
        <h1
          ref={finishHeading}
          tabIndex={-1}
          className="text-terracotta text-3xl font-bold outline-none"
        >
          {t('finish.title')}
        </h1>

        <MarbleJar
          count={count}
          label={t('finish.jarLabel', { count })}
          dropLast={drop?.added ?? false}
        />

        <p role="status" className="text-center">
          {drop ? (drop.added ? t('finish.added') : t('finish.already')) : null}
        </p>
        <p className="text-ink/70 font-numeric text-center text-sm tabular-nums">
          {t('finish.count', { count })}
        </p>

        <Card title={t('steps.plan.prompt')}>
          <p className="text-lg leading-relaxed">
            <Highlight>{ifThen}</Highlight>
          </p>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Button
            onClick={() => {
              setDrop(null);
              setState(rehearsalStart);
              setPhase('running');
            }}
          >
            {t('finish.again')}
          </Button>
          <Link href={home} className={ghostLink}>
            {t('finish.back')}
          </Link>
        </div>
      </div>
    );
  }

  if (phase === 'intro') {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
          <p className="text-ink/70 mt-1">{t('lead')}</p>
        </div>
        <Card title={manifestation.woop.wish} caption={t('intro')} margin />
        <div className="flex flex-col gap-2">
          <Button
            block
            onClick={() => {
              setState(rehearsalStart);
              setPhase('running');
            }}
          >
            {t('start')}
          </Button>
          <p className="text-ink/70 text-xs">{t('escHint')}</p>
        </div>
      </div>
    );
  }

  const step = REHEARSAL_STEPS[state.index];
  if (!step) return null;

  const stepNumber = state.index + 1;
  const remaining = remainingInStep(state);
  const elapsed = elapsedTotal(state);
  const tileIndex = processTileAt(state.elapsed, content.process.length);
  const tile = content.process[tileIndex];
  const breath = breathAt(state.elapsed);

  const stepName = t(`steps.${step.id}.name`);
  const stepPrompt = t(`steps.${step.id}.prompt`);

  // What a screen reader is told when a step opens: the step, its prompt, and
  // the person's own words. The countdown is not in here on purpose.
  const bodyFor = (id: RehearsalStepId): string => {
    if (id === 'why') return content.why.map((item) => item.text).join('；');
    if (id === 'obstacle') return content.obstacle;
    if (id === 'process') return tile?.text ?? '';
    if (id === 'plan') return ifThen;
    return '';
  };

  const spoken = [stepName, stepPrompt, bodyFor(step.id)].filter(Boolean).join(' ');

  return (
    <section aria-label={t('regionLabel')} className="flex flex-col gap-5">
      {/* One live region for the whole rehearsal: the words that changed, once,
          rather than a countdown read out second by second. */}
      <p className="sr-only" role="status" aria-live="polite">
        {spoken}
      </p>

      <div className="flex items-baseline justify-between gap-4">
        <p className="text-ink/70 font-numeric text-sm tabular-nums">
          {t('stepOf', { step: stepNumber, total: REHEARSAL_STEPS.length })}
        </p>
        <p aria-hidden className="font-numeric text-terracotta text-sm font-bold tabular-nums">
          {t('remaining', { seconds: remaining })}
        </p>
      </div>

      <div
        role="progressbar"
        aria-label={t('progressLabel')}
        aria-valuemin={0}
        aria-valuemax={REHEARSAL_SECONDS}
        aria-valuenow={Math.round(elapsed)}
        className="bg-kraft/30 h-1 w-full overflow-hidden rounded-full"
      >
        <div
          className="bg-terracotta h-full"
          style={{ width: `${(elapsed / REHEARSAL_SECONDS) * 100}%` }}
        />
      </div>

      <div>
        <h1
          ref={stepHeading}
          tabIndex={-1}
          className="text-terracotta text-3xl font-bold outline-none"
        >
          {stepName}
        </h1>
        <p className="mt-1">{stepPrompt}</p>
      </div>

      {step.id === 'settle' ? (
        <BreathingRing
          breath={breath}
          label={breath.phase === 'in' ? t('breath.in') : t('breath.out')}
          reducedMotion={reducedMotion}
        />
      ) : null}

      {step.id === 'why' ? (
        <ul className="flex flex-col gap-3">
          {content.why.map((item) => (
            <li key={item.id}>
              <Tile tone="outcome" label={item.text} caption={item.caption} />
            </li>
          ))}
        </ul>
      ) : null}

      {step.id === 'obstacle' ? (
        <Card margin>
          <p className="text-lg leading-relaxed">{content.obstacle}</p>
        </Card>
      ) : null}

      {step.id === 'process' && tile ? (
        <div className="flex flex-col gap-2">
          <Tile index={tileIndex + 1} label={tile.text} caption={tile.caption} />
          <p className="text-ink/70 font-numeric text-sm tabular-nums">
            {t('steps.process.position', {
              index: tileIndex + 1,
              total: content.process.length,
            })}
          </p>
        </div>
      ) : null}

      {step.id === 'plan' ? (
        <p className="text-xl leading-relaxed">
          <Highlight>{ifThen}</Highlight>
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => setState(previousStep(state))}>
          {t('controls.back')}
        </Button>
        {/* The label is the state, which is how a screen reader hears it. No
            aria-pressed beside it: a toggle says one or the other, not both. */}
        <Button variant="secondary" onClick={() => setState(setPaused(state, !state.paused))}>
          {state.paused ? t('controls.resume') : t('controls.pause')}
        </Button>
        <Button onClick={() => setState(nextStep(state))}>{t('controls.next')}</Button>
        <Button variant="ghost" onClick={leave}>
          {t('controls.stop')}
        </Button>
      </div>
      <p className="text-ink/70 text-xs">{t('escHint')}</p>
    </section>
  );
}

const ghostLink =
  'inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-terracotta-strong hover:underline';
