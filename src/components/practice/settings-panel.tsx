'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button, TextField } from '@/components/ui';
import { backupFileName } from '@/storage/backup';
import { usePractice } from './provider';

/**
 * 設定 — the four things there are: sound, a copy of everything, restoring a
 * copy, and deleting the lot.
 *
 * Deleting is the one action here that cannot be undone, so it asks for the
 * word to be typed rather than for a tap: there is no server-side copy to
 * restore from, and saying so plainly is kinder than a cheerful "Are you
 * sure?".
 */
export function SettingsPanel() {
  const t = useTranslations('settings');
  const practice = usePractice();
  const fileInput = useRef<HTMLInputElement>(null);
  const [confirmWord, setConfirmWord] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const expected = t('delete.word');

  async function exportBackup() {
    const backup = await practice.exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName(practice.today);
    link.click();
    URL.revokeObjectURL(url);
    setMessage(t('export.done'));
  }

  async function restore(file: File) {
    const result = await practice.restoreBackup(await file.text());
    if (!result.ok) {
      setMessage(t(`import.error.${result.reason}`));
      return;
    }
    setMessage(
      result.dropped > 0
        ? t('import.donePartly', { dropped: result.dropped })
        : t('import.done', { count: result.backup.manifestations.length }),
    );
  }

  async function deleteEverything() {
    await practice.deleteEverything();
    setConfirmWord('');
    setMessage(t('delete.done'));
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t('sound.title')}</h2>
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={practice.settings.soundOn}
            onChange={(event) =>
              void practice.updateSettings({ soundOn: event.target.checked })
            }
            className="accent-terracotta-strong mt-1 size-5"
          />
          <span>
            <span className="block font-bold">{t('sound.label')}</span>
            <span className="text-ink/70 block">{t('sound.hint')}</span>
          </span>
        </label>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t('export.title')}</h2>
        <p className="text-ink/80 text-sm">{t('export.body')}</p>
        <Button variant="secondary" onClick={() => void exportBackup()}>
          {t('export.action')}
        </Button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t('import.title')}</h2>
        <p className="text-ink/80 text-sm">{t('import.body')}</p>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          aria-label={t('import.action')}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void restore(file);
            // Cleared so choosing the same file twice still fires a change.
            event.target.value = '';
          }}
          className="border-ink/55 bg-paper min-h-11 rounded-xl border px-4 py-2 text-sm"
        />
      </section>

      <section className="border-kraft/60 flex flex-col gap-3 rounded-2xl border p-5">
        <h2 className="text-lg font-bold">{t('delete.title')}</h2>
        <p className="text-ink/80 text-sm">{t('delete.body')}</p>
        <TextField
          label={t('delete.label', { word: expected })}
          hint={t('delete.hint')}
          value={confirmWord}
          autoComplete="off"
          onChange={(event) => setConfirmWord(event.target.value)}
        />
        <Button
          variant="secondary"
          disabled={confirmWord.trim() !== expected}
          onClick={() => void deleteEverything()}
        >
          {t('delete.action')}
        </Button>
      </section>

      <p aria-live="polite" className="text-ink/80 text-sm">
        {message}
      </p>
    </div>
  );
}
