'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { BottomSheet, Button, Chip } from '@/components/ui';
import { exampleThemes, type ExampleAction } from '@/core/examples';
import type { Locale } from '@/i18n/routing';

/**
 * 看看別人的第一步 — the example 小行動 library, by theme. Tapping one puts it
 * on the board as an ordinary tile, which is then theirs to edit: the examples
 * are a way past a blank board, not a template to live inside.
 */
export function ExamplesSheet({
  open,
  locale,
  onClose,
  onPick,
}: {
  open: boolean;
  locale: Locale;
  onClose: () => void;
  onPick: (action: ExampleAction) => void;
}) {
  const t = useTranslations('board.suggest');
  const themes = exampleThemes(locale);
  const [themeId, setThemeId] = useState(themes[0]?.id);
  const theme = themes.find((candidate) => candidate.id === themeId) ?? themes[0];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('examplesTitle')}
      footer={
        <Button block variant="secondary" onClick={onClose}>
          {t('close')}
        </Button>
      }
    >
      <p className="text-ink/70 text-sm">{t('examplesLead')}</p>

      <div
        role="group"
        aria-label={t('themeLabel')}
        className="-mx-1 mt-4 flex flex-wrap gap-2 px-1"
      >
        {themes.map((candidate) => (
          <Chip
            key={candidate.id}
            selected={candidate.id === theme?.id}
            onClick={() => setThemeId(candidate.id)}
          >
            {candidate.name}
          </Chip>
        ))}
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {theme?.actions.map((action) => (
          <li key={action.id}>
            <button
              type="button"
              onClick={() => onPick(action)}
              className="border-kraft/60 bg-paper-2 hover:border-ink flex w-full cursor-pointer flex-col items-start gap-1 rounded-2xl border px-4 py-3 text-start"
            >
              <span className="font-bold">{action.text}</span>
              <span className="text-ink/70 text-sm">{action.when}</span>
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
