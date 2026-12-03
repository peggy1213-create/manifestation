'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Chip } from '@/components/ui';

type Choice = 'system' | 'light' | 'dark';

/**
 * Styleguide only. The app itself follows the reader's system setting; this
 * forces one mode so both can be checked on one screen. `data-theme` on <html>
 * is what globals.css reads, and it is deliberately not persisted — a reviewer
 * should land on the real, system-driven page every time.
 */
export function ThemeToggle() {
  const t = useTranslations('styleguide.theme');
  const [choice, setChoice] = useState<Choice>('system');

  const pick = (next: Choice) => {
    setChoice(next);
    const root = document.documentElement;
    if (next === 'system') delete root.dataset.theme;
    else root.dataset.theme = next;
  };

  const choices: Choice[] = ['system', 'light', 'dark'];

  return (
    <div role="group" aria-label={t('label')} className="flex flex-wrap gap-2">
      {choices.map((option) => (
        <Chip key={option} selected={choice === option} onClick={() => pick(option)}>
          {t(option)}
        </Chip>
      ))}
    </div>
  );
}
