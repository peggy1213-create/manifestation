'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BottomSheet, Button, TextArea } from '@/components/ui';
import { marbleKinds, type MarbleKind } from '@/core/jar';
import { mentionsSelfHarm } from '@/core/safety';
import { FIELD_MAX_LENGTH } from '@/core/woop';
import { marbleColour } from './jar';
import { SafetyCard } from './safety-card';

/**
 * 記下今天 — the sheet where a day gets written down.
 *
 * It opens with what is already recorded for today already ticked, so it reads
 * as "here is today" rather than "add another one": a day can be corrected,
 * and unticking takes the marble back out.
 *
 * Nothing in here asks how well it went. The three ticks are things you did,
 * the note is optional, and a day with none of them ticked is a day that
 * closes quietly.
 */
export function RecordSheet({
  open,
  onClose,
  locale,
  initialKinds,
  initialNote,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  locale: string;
  initialKinds: readonly MarbleKind[];
  initialNote: string;
  onSave: (kinds: MarbleKind[], note: string) => Promise<void>;
}) {
  const t = useTranslations('record');
  const [kinds, setKinds] = useState<MarbleKind[]>([...initialKinds]);
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [safetyDismissed, setSafetyDismissed] = useState(false);

  // Reopening the sheet should show today as it stands now, not as it stood
  // the first time the sheet was built.
  useEffect(() => {
    if (!open) return;
    setKinds([...initialKinds]);
    setNote(initialNote);
    setSaving(false);
  }, [open, initialKinds, initialNote]);

  const atRisk = useMemo(() => mentionsSelfHarm(note), [note]);

  function toggle(kind: MarbleKind) {
    setKinds((current) =>
      current.includes(kind) ? current.filter((one) => one !== kind) : [...current, kind],
    );
  }

  async function save() {
    setSaving(true);
    await onSave(kinds, note.trim());
    onClose();
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('title')}
      footer={
        <>
          <Button block onClick={() => void save()} disabled={saving}>
            {saving ? t('saving') : t('save')}
          </Button>
          <Button variant="ghost" block onClick={onClose}>
            {t('cancel')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm font-bold">{t('kindsLabel')}</legend>
          <p className="text-ink/70 text-sm">{t('kindsHint')}</p>
          <div className="flex flex-col gap-2">
            {marbleKinds.map((kind) => {
              const selected = kinds.includes(kind);
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggle(kind)}
                  className={`flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-2xl border p-4 text-start ${
                    selected ? 'border-terracotta bg-terracotta/10' : 'border-ink/55 bg-transparent'
                  }`}
                >
                  <span
                    aria-hidden
                    className="border-ink/20 size-4 shrink-0 rounded-full border"
                    style={{ backgroundColor: selected ? marbleColour[kind] : 'transparent' }}
                  />
                  <span>
                    <span className="block font-bold">{t(`kind.${kind}.label`)}</span>
                    <span className="text-ink/70 block text-sm">{t(`kind.${kind}.hint`)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <TextArea
          label={t('noteLabel')}
          hint={t('noteHint')}
          placeholder={t('notePlaceholder')}
          rows={3}
          maxLength={FIELD_MAX_LENGTH}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />

        {atRisk && !safetyDismissed ? (
          <SafetyCard locale={locale} onDismiss={() => setSafetyDismissed(true)} />
        ) : null}
      </div>
    </BottomSheet>
  );
}
