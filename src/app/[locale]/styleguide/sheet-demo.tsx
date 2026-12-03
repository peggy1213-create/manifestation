'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { BottomSheet, Button, TextArea } from '@/components/ui';

/** Opens the sheet, so the styleguide shows it in the state it is used in. */
export function SheetDemo() {
  const t = useTranslations('styleguide.demo');
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {t('sheetOpen')}
      </Button>
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={t('sheetTitle')}
        footer={
          <>
            <Button block onClick={() => setOpen(false)}>
              {t('sheetSave')}
            </Button>
            <Button variant="ghost" block onClick={() => setOpen(false)}>
              {t('sheetCancel')}
            </Button>
          </>
        }
      >
        <TextArea
          label={t('noteLabel')}
          hint={t('noteHint')}
          placeholder={t('notePlaceholder')}
          maxLength={500}
        />
      </BottomSheet>
    </>
  );
}
