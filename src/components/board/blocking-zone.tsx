'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card, Highlight, TextArea, TextField } from '@/components/ui';
import { OUT_OF_MY_HANDS_MAX_LENGTH } from '@/core/board';
import { FIELD_MAX_LENGTH, type Woop } from '@/core/woop';

/**
 * 擋住我的 — the obstacle inside the person, the if-then plan that answers it,
 * and one line for what is not theirs to carry.
 *
 * The obstacle and the plan belong to the 顯化 itself, not to the board, so
 * what is written here is the same text the rehearsal reads. Each field writes
 * when it is left rather than on every keystroke.
 */
export function BlockingZone({
  woop,
  outOfMyHands,
  onWoopChange,
  onOutOfMyHandsChange,
}: {
  woop: Woop;
  outOfMyHands: string;
  onWoopChange: (woop: Woop) => void;
  onOutOfMyHandsChange: (line: string) => void;
}) {
  const t = useTranslations('board.blocking');
  const [draft, setDraft] = useState({ ...woop, outOfMyHands });

  // Another zone can save the same 顯化 (a suggestion taken from the plan), so
  // follow the record back down while this zone is not being typed in.
  useEffect(() => {
    setDraft({ ...woop, outOfMyHands });
  }, [woop, outOfMyHands]);

  const commitWoop = () =>
    onWoopChange({
      wish: draft.wish,
      outcome: draft.outcome,
      obstacle: draft.obstacle,
      plan: draft.plan,
    });

  const hasPlan = draft.plan.cue.trim() !== '' && draft.plan.action.trim() !== '';

  return (
    <div className="flex flex-col gap-4">
      <TextArea
        label={t('obstacleLabel')}
        hint={t('obstacleHint')}
        placeholder={t('obstaclePlaceholder')}
        rows={2}
        maxLength={FIELD_MAX_LENGTH}
        value={draft.obstacle}
        onChange={(event) => setDraft({ ...draft, obstacle: event.target.value })}
        onBlur={commitWoop}
      />

      <Card className="flex flex-col gap-4">
        <TextField
          label={t('cueLabel')}
          placeholder={t('cuePlaceholder')}
          maxLength={FIELD_MAX_LENGTH}
          value={draft.plan.cue}
          onChange={(event) =>
            setDraft({ ...draft, plan: { ...draft.plan, cue: event.target.value } })
          }
          onBlur={commitWoop}
        />
        <TextField
          label={t('actionLabel')}
          placeholder={t('actionPlaceholder')}
          maxLength={FIELD_MAX_LENGTH}
          value={draft.plan.action}
          onChange={(event) =>
            setDraft({ ...draft, plan: { ...draft.plan, action: event.target.value } })
          }
          onBlur={commitWoop}
        />
        {hasPlan ? (
          <p className="leading-relaxed">
            <Highlight>
              {t('ifThen', { cue: draft.plan.cue.trim(), action: draft.plan.action.trim() })}
            </Highlight>
          </p>
        ) : (
          <p className="text-ink/70 text-sm">{t('ifThenHint')}</p>
        )}
      </Card>

      <TextField
        label={t('outOfMyHandsLabel')}
        hint={t('outOfMyHandsHint')}
        placeholder={t('outOfMyHandsPlaceholder')}
        maxLength={OUT_OF_MY_HANDS_MAX_LENGTH}
        value={draft.outOfMyHands}
        onChange={(event) => setDraft({ ...draft, outOfMyHands: event.target.value })}
        onBlur={() => onOutOfMyHandsChange(draft.outOfMyHands)}
      />
    </div>
  );
}
