'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BottomSheet, Button, TextField } from '@/components/ui';

const LABEL_MAX_LENGTH = 40;

/**
 * 罐子滿了 — thirty marbles, so this jar gets a name and a lid, and stands on
 * the shelf. A name is asked for but not required: the shelf calls an unnamed
 * jar by its number rather than refusing to close it.
 */
export function SealSheet({
  open,
  jarIndex,
  onClose,
  onSeal,
}: {
  open: boolean;
  jarIndex: number;
  onClose: () => void;
  onSeal: (label: string) => void;
}) {
  const t = useTranslations('jar');
  const [label, setLabel] = useState('');

  useEffect(() => {
    if (open) setLabel('');
  }, [open]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('seal.title')}
      footer={
        <>
          <Button block onClick={() => onSeal(label.trim())}>
            {t('seal.confirm')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('seal.later')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p>{t('seal.body', { jar: jarIndex })}</p>
        <TextField
          label={t('seal.labelField')}
          hint={t('seal.labelHint')}
          placeholder={t('seal.labelPlaceholder')}
          maxLength={LABEL_MAX_LENGTH}
          value={label}
          onChange={(event) => setLabel(event.target.value)}
        />
      </div>
    </BottomSheet>
  );
}
