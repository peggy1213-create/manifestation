'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button, Card, EmptyState, Slider, TextArea, TextField } from '@/components/ui';
import { useToday } from '@/components/viewer-time-zone';
import {
  clampLikelihood,
  LIKELIHOOD_MAX,
  LIKELIHOOD_MIN,
  suggestsSmallerWish,
} from '@/core/likelihood';
import { MAX_STEPS, STEP_MAX_LENGTH, stepsFromText, stepsToText } from '@/core/steps';
import { FIELD_MAX_LENGTH, formatIfThen, WISH_MAX_LENGTH } from '@/core/woop';
import { useClearPath } from '@/storage/use-clear-path';
import type { Manifestation } from '@/storage/types';
import { appPaths } from './paths';

/** One question per screen, in the order the evidence wants them asked. */
const questions = ['wish', 'outcome', 'obstacle', 'plan', 'steps', 'likelihood'] as const;

/** How long after the last keystroke the draft is written down. */
const AUTOSAVE_MS = 400;

/**
 * The builder. 願望 → 最好的結果 → 內在阻礙 → 如果…就… → 過程步驟 → 可能性,
 * one screen at a time, autosaved after every answer.
 *
 * The outcome is never the last word: the obstacle and the if-then plan come
 * straight after it, every time (CLAUDE.md, first two product rules).
 */
export function Builder({ id }: { id: string | null }) {
  const t = useTranslations('builder');
  const locale = useLocale();
  const router = useRouter();
  const today = useToday();
  const { ready, records, save, create } = useClearPath();

  // Made once, and only written down when the first answer is typed, so
  // opening the builder and walking away leaves nothing behind. `startDate` is
  // filled at that moment, in the reader's own zone rather than the build's.
  const [blank] = useState(() => create(''));
  const [draft, setDraft] = useState<Manifestation | null>(null);
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);
  const unsaved = useRef(false);
  const named = useRef(false);

  const stored = id ? (records.find((record) => record.id === id) ?? null) : null;
  const record = draft ?? stored ?? blank;

  useEffect(() => {
    if (stored && !draft) setDraft(stored);
  }, [stored, draft]);

  useEffect(() => {
    if (!draft || !unsaved.current) return;
    const timer = setTimeout(() => {
      unsaved.current = false;
      void save(draft).then(() => setSaved(true));
      // So a reload comes back to this draft instead of starting a new one.
      if (!id && !named.current) {
        named.current = true;
        window.history.replaceState(null, '', appPaths.edit(locale, draft.id));
      }
    }, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [draft, save, id, locale]);

  function update(change: Partial<Manifestation>) {
    unsaved.current = true;
    setDraft({ ...record, ...change, startDate: record.startDate || today });
  }

  function updateWoop(change: Partial<Manifestation['woop']>) {
    update({ woop: { ...record.woop, ...change } });
  }

  if (!ready) return <p className="text-ink/70 text-sm">{t('loading')}</p>;

  if (id && !stored && !draft) {
    return (
      <EmptyState
        title={t('notFound')}
        body={t('notFoundBody')}
        action={
          <Link href={appPaths.list(locale)} className="text-terracotta-strong underline">
            {t('backToList')}
          </Link>
        }
      />
    );
  }

  const question = questions[step]!;
  const last = step === questions.length - 1;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-ink/70 font-numeric text-sm tabular-nums">
          {t('stepOf', { step: step + 1, total: questions.length })}
        </p>
        <h1 className="text-terracotta mt-1 text-2xl leading-snug font-bold">
          {t(`${question}.question`)}
        </h1>
        <ol aria-hidden className="mt-3 flex gap-1.5">
          {questions.map((name, position) => (
            <li
              key={name}
              className={`h-1.5 grow rounded-full ${
                position <= step ? 'bg-terracotta' : 'bg-kraft/40'
              }`}
            />
          ))}
        </ol>
      </div>

      {question === 'wish' ? (
        <TextArea
          label={t('wish.label')}
          hint={t('wish.hint')}
          placeholder={t('wish.placeholder')}
          maxLength={WISH_MAX_LENGTH}
          rows={3}
          value={record.woop.wish}
          onChange={(event) => updateWoop({ wish: event.target.value })}
        />
      ) : null}

      {question === 'outcome' ? (
        <div className="flex flex-col gap-4">
          {/* 看到、聽到、感覺 — mental contrasting works on a picture, and a
              picture needs more than one sense in it. */}
          <Card caption={t('outcome.prompts')}>
            <ul className="flex flex-col gap-1 text-sm">
              {(['see', 'hear', 'feel'] as const).map((sense) => (
                <li key={sense}>· {t(`outcome.${sense}`)}</li>
              ))}
            </ul>
          </Card>
          <TextArea
            label={t('outcome.label')}
            hint={t('outcome.hint')}
            placeholder={t('outcome.placeholder')}
            maxLength={FIELD_MAX_LENGTH}
            rows={5}
            value={record.woop.outcome}
            onChange={(event) => updateWoop({ outcome: event.target.value })}
          />
        </div>
      ) : null}

      {question === 'obstacle' ? (
        <TextArea
          label={t('obstacle.label')}
          hint={t('obstacle.hint')}
          placeholder={t('obstacle.placeholder')}
          maxLength={FIELD_MAX_LENGTH}
          rows={4}
          value={record.woop.obstacle}
          onChange={(event) => updateWoop({ obstacle: event.target.value })}
        />
      ) : null}

      {question === 'plan' ? <PlanQuestion record={record} onChange={updateWoop} /> : null}

      {question === 'steps' ? <StepsQuestion record={record} onChange={update} /> : null}

      {question === 'likelihood' ? (
        <LikelihoodQuestion record={record} onChange={update} onSmaller={() => setStep(0)} />
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
          {t('back')}
        </Button>
        {last ? (
          <Button
            onClick={() => {
              if (draft && unsaved.current) void save(draft);
              router.push(appPaths.list(locale));
            }}
          >
            {t('finish')}
          </Button>
        ) : (
          <Button onClick={() => setStep(step + 1)}>{t('next')}</Button>
        )}
      </div>

      <p className="text-ink/70 text-center text-xs" aria-live="polite">
        {saved ? t('saved') : ' '}
      </p>
    </div>
  );
}

/** 如果…就…, with the sentence written out underneath as it is typed. */
function PlanQuestion({
  record,
  onChange,
}: {
  record: Manifestation;
  onChange: (change: Partial<Manifestation['woop']>) => void;
}) {
  const t = useTranslations('builder.plan');
  const locale = useLocale();
  const { cue, action } = record.woop.plan;
  const both = cue.trim().length > 0 && action.trim().length > 0;

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label={t('cueLabel')}
        hint={t('cueHint')}
        placeholder={t('cuePlaceholder')}
        maxLength={FIELD_MAX_LENGTH}
        value={cue}
        onChange={(event) => onChange({ plan: { cue: event.target.value, action } })}
      />
      <TextField
        label={t('actionLabel')}
        hint={t('actionHint')}
        placeholder={t('actionPlaceholder')}
        maxLength={FIELD_MAX_LENGTH}
        value={action}
        onChange={(event) => onChange({ plan: { cue, action: event.target.value } })}
      />
      <Card title={t('previewLabel')}>
        <p aria-live="polite" className="text-lg leading-relaxed font-bold">
          {both ? (
            formatIfThen({ cue, action }, locale)
          ) : (
            <span className="text-ink/70 text-base font-normal">{t('previewWaiting')}</span>
          )}
        </p>
      </Card>
    </div>
  );
}

/** 過程步驟: one action per line, each with its own 什麼時候 and 在哪裡. */
function StepsQuestion({
  record,
  onChange,
}: {
  record: Manifestation;
  onChange: (change: Partial<Manifestation>) => void;
}) {
  const t = useTranslations('builder.steps');
  const rows = record.steps.map((step, index) => ({ step, index }));
  const written = rows.filter(({ step }) => step.what.trim().length > 0);

  function setRow(index: number, change: Partial<Manifestation['steps'][number]>) {
    onChange({
      steps: record.steps.map((step, position) =>
        position === index ? { ...step, ...change } : step,
      ),
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <TextArea
        label={t('label')}
        hint={t('hint', { max: MAX_STEPS })}
        placeholder={t('placeholder')}
        rows={5}
        value={stepsToText(record.steps)}
        onChange={(event) => onChange({ steps: stepsFromText(event.target.value, record.steps) })}
      />

      <h2 className="text-sm font-bold">{t('detailsLabel')}</h2>
      {written.length === 0 ? (
        <p className="text-ink/70 text-sm">{t('none')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {written.map(({ step, index }, position) => (
            <li key={index}>
              <Card title={`${position + 1}. ${step.what}`}>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <TextField
                    className="grow"
                    label={t('when')}
                    placeholder={t('whenPlaceholder')}
                    maxLength={STEP_MAX_LENGTH}
                    value={step.when}
                    onChange={(event) => setRow(index, { when: event.target.value })}
                  />
                  <TextField
                    className="grow"
                    label={t('where')}
                    placeholder={t('wherePlaceholder')}
                    maxLength={STEP_MAX_LENGTH}
                    value={step.where}
                    onChange={(event) => setRow(index, { where: event.target.value })}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 可能性 1–10. Below 4, a smaller wish is offered — offered, not imposed. */
function LikelihoodQuestion({
  record,
  onChange,
  onSmaller,
}: {
  record: Manifestation;
  onChange: (change: Partial<Manifestation>) => void;
  onSmaller: () => void;
}) {
  const t = useTranslations('builder.likelihood');
  const [dismissed, setDismissed] = useState(false);
  const words = t.raw('words') as string[];

  return (
    <div className="flex flex-col gap-4">
      <Slider
        label={t('label')}
        min={LIKELIHOOD_MIN}
        max={LIKELIHOOD_MAX}
        defaultValue={record.likelihood ?? 5}
        scaleWords={words}
        onChange={(event) => {
          setDismissed(false);
          onChange({ likelihood: clampLikelihood(Number(event.target.value)) });
        }}
      />
      <p className="text-ink/70 text-sm">{t('hint')}</p>

      {suggestsSmallerWish(record.likelihood) && !dismissed ? (
        <Card title={t('smallerTitle')} margin>
          <p className="text-sm leading-relaxed">{t('smallerBody')}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={onSmaller}>{t('smallerAction')}</Button>
            <Button variant="secondary" onClick={() => setDismissed(true)}>
              {t('keep')}
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
