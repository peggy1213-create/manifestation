'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BottomSheet, Button, Card, Chip, Highlight, TextArea } from '@/components/ui';
import type { Woop } from '@/core/woop';

/** What the ritual hands back when the lid goes on. */
export interface RitualResult {
  /** The practice card was read through — one honey marble. */
  practice: boolean;
  /** 做到了 — one terracotta marble. */
  promise: boolean;
  note: string;
  steps: readonly string[];
}

export type RitualStart = 'practice' | 'promise';

type Step = 'practice' | 'promise' | 'note';

const NOTE_MAX_LENGTH = 120;

/**
 * 今天的練習, in a sheet over the jar.
 *
 * Three screens, each one tap: read the practice card, say whether the promise
 * was kept, add a line if there is one to add. It is short on purpose — the
 * whole thing has to be done inside half a minute, and from the shortcut in a
 * couple of taps — and 「還沒，晚點再說」 is on every one of them, with nothing
 * written down and nothing said about it.
 *
 * Marbles are only handed back at the end. Closing the sheet any other way —
 * the backdrop, Escape, 晚點再說 — records nothing at all.
 */
export function RitualSheet({
  open,
  start,
  woop,
  steps,
  onClose,
  onDone,
}: {
  open: boolean;
  /** The shortcut opens straight on the promise step. */
  start: RitualStart;
  woop: Woop;
  /** 小行動 offered as optional chips. */
  steps: readonly string[];
  onClose: () => void;
  onDone: (result: RitualResult) => void;
}) {
  const t = useTranslations('jar');
  const [step, setStep] = useState<Step>(start);
  const [kept, setKept] = useState(false);
  const [note, setNote] = useState('');
  const [marked, setMarked] = useState<readonly string[]>([]);

  // A fresh ritual every time it opens, starting wherever it was opened from.
  useEffect(() => {
    if (!open) return;
    setStep(start);
    setKept(false);
    setNote('');
    setMarked([]);
  }, [open, start]);

  const later = (
    <Button variant="ghost" onClick={onClose}>
      {t('ritual.later')}
    </Button>
  );

  const finish = () =>
    onDone({
      // The card only counts when it was actually on screen: the shortcut
      // skips it, and skipping it earns nothing.
      practice: start === 'practice',
      promise: kept,
      note: note.trim(),
      steps: marked,
    });

  if (step === 'practice') {
    return (
      <BottomSheet
        open={open}
        onClose={onClose}
        title={t('ritual.practiceTitle')}
        footer={
          <>
            <Button block onClick={() => setStep('promise')}>
              {t('ritual.next')}
            </Button>
            {later}
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-ink/70 text-sm">{t('ritual.practiceLead')}</p>
          <Card caption={t('ritual.planLabel')} margin>
            <p className="text-lg leading-snug font-bold">
              {t.rich('ifThen', {
                cue: woop.plan.cue,
                action: woop.plan.action,
                mark: (chunks) => <Highlight>{chunks}</Highlight>,
              })}
            </p>
          </Card>
          <Card caption={t('ritual.obstacleLabel')}>
            <p>{woop.obstacle}</p>
          </Card>
        </div>
      </BottomSheet>
    );
  }

  if (step === 'promise') {
    return (
      <BottomSheet
        open={open}
        onClose={onClose}
        title={t('ritual.promiseTitle')}
        footer={
          <>
            <Button
              block
              onClick={() => {
                setKept(true);
                setStep('note');
              }}
            >
              {t('ritual.did')}
            </Button>
            <Button
              block
              variant="secondary"
              onClick={() => {
                setKept(false);
                // Nothing was earned on this run — the shortcut skipped the
                // practice card — so there is nothing for a note to sit on and
                // nothing to drop. It closes, and says nothing about it.
                if (start === 'promise') onClose();
                else setStep('note');
              }}
            >
              {t('ritual.didNot')}
            </Button>
            {later}
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-ink/70 text-sm">{t('ritual.stepsLabel')}</p>
          <ul className="flex flex-wrap gap-2">
            {steps.map((item) => (
              <li key={item}>
                <Chip
                  selected={marked.includes(item)}
                  onClick={() =>
                    setMarked((current) =>
                      current.includes(item)
                        ? current.filter((one) => one !== item)
                        : [...current, item],
                    )
                  }
                >
                  {item}
                </Chip>
              </li>
            ))}
          </ul>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('ritual.noteTitle')}
      footer={
        <>
          <Button block onClick={finish}>
            {t('ritual.drop')}
          </Button>
          {later}
        </>
      }
    >
      <TextArea
        label={t('ritual.noteLabel')}
        hint={t('ritual.noteHint')}
        placeholder={t('ritual.notePlaceholder')}
        rows={2}
        maxLength={NOTE_MAX_LENGTH}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
    </BottomSheet>
  );
}
