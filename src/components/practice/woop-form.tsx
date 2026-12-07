'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, TextArea, TextField } from '@/components/ui';
import { mentionsSelfHarm } from '@/core/safety';
import {
  FIELD_MAX_LENGTH,
  WISH_MAX_LENGTH,
  emptyWoop,
  normaliseWoop,
  validateWoop,
  type Woop,
  type WoopField,
} from '@/core/woop';
import { usePractice } from './provider';
import { SafetyCard } from './safety-card';

/**
 * Writing a 顯化: 願望 → 結果 → 障礙 → 計畫, in that order and on one page.
 *
 * The order is the method, not a layout choice. Picturing the outcome on its
 * own is the part that quietly costs you effort (Oettingen & Mayer, 2002), so
 * the form will not store an outcome without the obstacle and the if-then plan
 * that answer it — `validateWoop` makes all five fields required, which is why
 * there is no "save a draft" here.
 */
export function WoopForm({ locale }: { locale: string }) {
  const t = useTranslations('woop');
  const router = useRouter();
  const practice = usePractice();
  const [draft, setDraft] = useState<Woop>(emptyWoop);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [safetyDismissed, setSafetyDismissed] = useState(false);

  const problems = useMemo(() => validateWoop(draft), [draft]);

  // Everything someone has typed, scanned in their own browser. The text is
  // never stored anywhere for this, never counted, and never sent.
  const atRisk = useMemo(
    () =>
      mentionsSelfHarm(
        [draft.wish, draft.outcome, draft.obstacle, draft.plan.cue, draft.plan.action].join('\n'),
      ),
    [draft],
  );

  const errorFor = (field: WoopField): string | undefined => {
    if (!showErrors) return undefined;
    const problem = problems.find((candidate) => candidate.field === field);
    if (!problem) return undefined;
    return problem.reason === 'empty' ? t(`error.${field}`) : t('error.tooLong');
  };

  const set = (field: 'wish' | 'outcome' | 'obstacle') => (value: string) =>
    setDraft((current) => ({ ...current, [field]: value }));

  const setPlan = (field: 'cue' | 'action') => (value: string) =>
    setDraft((current) => ({ ...current, plan: { ...current.plan, [field]: value } }));

  async function save() {
    if (problems.length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    await practice.start(normaliseWoop(draft));
    router.push(`/${locale}/today/`);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="flex flex-col gap-8"
    >
      <Step n={1} title={t('wish.title')} lead={t('wish.lead')}>
        <TextArea
          label={t('wish.label')}
          hint={t('wish.hint')}
          placeholder={t('wish.placeholder')}
          rows={2}
          maxLength={WISH_MAX_LENGTH}
          value={draft.wish}
          error={errorFor('wish')}
          onChange={(event) => set('wish')(event.target.value)}
        />
      </Step>

      <Step n={2} title={t('outcome.title')} lead={t('outcome.lead')}>
        <TextArea
          label={t('outcome.label')}
          hint={t('outcome.hint')}
          placeholder={t('outcome.placeholder')}
          maxLength={FIELD_MAX_LENGTH}
          value={draft.outcome}
          error={errorFor('outcome')}
          onChange={(event) => set('outcome')(event.target.value)}
        />
      </Step>

      <Step n={3} title={t('obstacle.title')} lead={t('obstacle.lead')}>
        <TextArea
          label={t('obstacle.label')}
          hint={t('obstacle.hint')}
          placeholder={t('obstacle.placeholder')}
          maxLength={FIELD_MAX_LENGTH}
          value={draft.obstacle}
          error={errorFor('obstacle')}
          onChange={(event) => set('obstacle')(event.target.value)}
        />
      </Step>

      <Step n={4} title={t('plan.title')} lead={t('plan.lead')}>
        <div className="flex flex-col gap-4">
          <TextField
            label={t('plan.cueLabel')}
            hint={t('plan.cueHint')}
            placeholder={t('plan.cuePlaceholder')}
            value={draft.plan.cue}
            error={errorFor('cue')}
            onChange={(event) => setPlan('cue')(event.target.value)}
          />
          <TextField
            label={t('plan.actionLabel')}
            hint={t('plan.actionHint')}
            placeholder={t('plan.actionPlaceholder')}
            value={draft.plan.action}
            error={errorFor('action')}
            onChange={(event) => setPlan('action')(event.target.value)}
          />
        </div>
      </Step>

      {atRisk && !safetyDismissed ? (
        <SafetyCard locale={locale} onDismiss={() => setSafetyDismissed(true)} />
      ) : null}

      <div className="flex flex-col gap-2">
        <Button type="submit" block disabled={saving}>
          {saving ? t('saving') : t('save')}
        </Button>
        {showErrors && problems.length > 0 ? (
          <p role="alert" className="text-sm font-bold">
            {t('error.summary')}
          </p>
        ) : (
          <p className="text-ink/70 text-sm">{t('privateNote')}</p>
        )}
      </div>
    </form>
  );
}

function Step({
  n,
  title,
  lead,
  children,
}: {
  n: number;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="bg-terracotta-strong text-on-accent font-numeric mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums"
        >
          {n}
        </span>
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="text-ink/70 text-sm">{lead}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
