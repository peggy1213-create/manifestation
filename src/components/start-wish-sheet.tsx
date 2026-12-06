'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { BottomSheet, Button, TextArea, TextField } from '@/components/ui';
import {
  FIELD_MAX_LENGTH,
  WISH_MAX_LENGTH,
  emptyWoop,
  normaliseWoop,
  validateWoop,
  type Woop,
  type WoopField,
} from '@/core/woop';

/**
 * Writing down a 顯化, in the shortest form the product rules allow.
 *
 * All four parts are asked for together because none of them stands alone: an
 * outcome with no obstacle and no if-then plan is the thing the evidence says
 * does not work, so the form cannot save one (src/core/woop.ts).
 */
export function StartWishSheet({
  open,
  onClose,
  onStart,
}: {
  open: boolean;
  onClose: () => void;
  onStart: (woop: Woop) => void;
}) {
  const t = useTranslations('start');
  const [draft, setDraft] = useState<Woop>(emptyWoop);
  const [shown, setShown] = useState(false);

  const problems = validateWoop(draft);
  const problemFor = (field: WoopField) =>
    shown ? problems.find((problem) => problem.field === field) : undefined;
  const errorFor = (field: WoopField) => {
    const problem = problemFor(field);
    return problem ? t(`error.${problem.reason}`) : undefined;
  };

  const set = (change: Partial<Woop>) => setDraft((current) => ({ ...current, ...change }));
  const setPlan = (change: Partial<Woop['plan']>) =>
    setDraft((current) => ({ ...current, plan: { ...current.plan, ...change } }));

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('title')}
      footer={
        <>
          <Button
            block
            onClick={() => {
              setShown(true);
              if (problems.length > 0) return;
              onStart(normaliseWoop(draft));
              setDraft(emptyWoop);
              setShown(false);
            }}
          >
            {t('save')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('cancel')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <TextField
          label={t('wish')}
          hint={t('wishHint')}
          placeholder={t('wishPlaceholder')}
          maxLength={WISH_MAX_LENGTH}
          value={draft.wish}
          error={errorFor('wish')}
          onChange={(event) => set({ wish: event.target.value })}
        />
        <TextArea
          label={t('outcome')}
          hint={t('outcomeHint')}
          placeholder={t('outcomePlaceholder')}
          rows={2}
          maxLength={FIELD_MAX_LENGTH}
          value={draft.outcome}
          error={errorFor('outcome')}
          onChange={(event) => set({ outcome: event.target.value })}
        />
        <TextArea
          label={t('obstacle')}
          hint={t('obstacleHint')}
          placeholder={t('obstaclePlaceholder')}
          rows={2}
          maxLength={FIELD_MAX_LENGTH}
          value={draft.obstacle}
          error={errorFor('obstacle')}
          onChange={(event) => set({ obstacle: event.target.value })}
        />
        <TextField
          label={t('cue')}
          hint={t('cueHint')}
          placeholder={t('cuePlaceholder')}
          maxLength={FIELD_MAX_LENGTH}
          value={draft.plan.cue}
          error={errorFor('cue')}
          onChange={(event) => setPlan({ cue: event.target.value })}
        />
        <TextField
          label={t('action')}
          hint={t('actionHint')}
          placeholder={t('actionPlaceholder')}
          maxLength={FIELD_MAX_LENGTH}
          value={draft.plan.action}
          error={errorFor('action')}
          onChange={(event) => setPlan({ action: event.target.value })}
        />
      </div>
    </BottomSheet>
  );
}
