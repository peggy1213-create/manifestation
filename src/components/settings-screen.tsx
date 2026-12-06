'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { Button, Card } from '@/components/ui';
import { readBackupFile, writeBackupFile } from '@/components/backup-file';
import { useToday } from '@/components/viewer-time-zone';
import { daysSinceBackup, shouldRemindAboutBackup } from '@/core/backup';
import { toUtcDate } from '@/core/date';
import { daysWithMarbles } from '@/core/marbles';
import { LOCAL_USER, clientStore } from '@/storage/client';
import type { Preferences } from '@/storage/types';

interface Loaded {
  preferences: Preferences;
  daysWithMarbles: number;
}

type Restore = 'done' | 'unreadable' | null;

/**
 * Settings: the clink, and the backup file.
 *
 * The backup reminder lives here rather than on the main screen. Someone
 * opening their jar wants to put a marble in it, not to be told about a file,
 * and a warning on the way in would be exactly the kind of nagging the product
 * rules rule out. Here it is a line of text, and only when it is true.
 */
export function SettingsScreen() {
  const t = useTranslations('settings');
  const format = useFormatter();
  const today = useToday();
  const [data, setData] = useState<Loaded | null>(null);
  const [restored, setRestored] = useState<Restore>(null);
  const file = useRef<HTMLInputElement>(null);

  const load = useCallback(async (): Promise<Loaded> => {
    const store = clientStore();
    const preferences = await store.getPreferences(LOCAL_USER);
    const manifestations = await store.listManifestations(LOCAL_USER);
    const marbles = (
      await Promise.all(manifestations.map((record) => store.listMarbles(LOCAL_USER, record.id)))
    ).flat();
    return { preferences, daysWithMarbles: daysWithMarbles(marbles) };
  }, []);

  useEffect(() => {
    let live = true;
    void load().then((next) => {
      if (live) setData(next);
    });
    return () => {
      live = false;
    };
  }, [load]);

  if (!data) {
    return <p className="text-ink/70">{t('loading')}</p>;
  }

  const { preferences } = data;
  const state = {
    daysWithMarbles: data.daysWithMarbles,
    cardSeenOn: preferences.backupCardSeenOn,
    lastBackupOn: preferences.lastBackupOn,
  };
  const since = daysSinceBackup(state, today);

  const save = async (change: Partial<Preferences>) => {
    const store = clientStore();
    const next: Preferences = { ...preferences, ...change };
    await store.savePreferences(next);
    setData((current) => (current ? { ...current, preferences: next } : current));
  };

  const restore = async (picked: File) => {
    const backup = await readBackupFile(picked);
    if (!backup) {
      setRestored('unreadable');
      return;
    }
    const store = clientStore();
    await store.importAll(LOCAL_USER, backup);
    setRestored('done');
    setData(await load());
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      <Card title={t('sound.title')} caption={t('sound.body')}>
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="accent-terracotta-strong size-5"
            checked={preferences.sound}
            onChange={(event) => void save({ sound: event.target.checked })}
          />
          {t('sound.label')}
        </label>
      </Card>

      <Card title={t('backup.title')} caption={t('backup.body')}>
        <div className="flex flex-col gap-3">
          {shouldRemindAboutBackup(state, today) ? (
            <p className="font-bold">
              {since === null ? t('backup.never') : t('backup.stale', { days: since })}
            </p>
          ) : preferences.lastBackupOn ? (
            <p className="text-ink/70 font-numeric text-sm">
              {t('backup.last', {
                date: format.dateTime(toUtcDate(preferences.lastBackupOn), {
                  timeZone: 'UTC',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                }),
              })}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={async () => {
                await writeBackupFile(clientStore(), LOCAL_USER);
                await save({ lastBackupOn: today });
              }}
            >
              {t('backup.write')}
            </Button>
            <Button variant="secondary" onClick={() => file.current?.click()}>
              {t('backup.restore')}
            </Button>
          </div>

          {/* Reading a file the person picked. It never goes anywhere. */}
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label={t('backup.restore')}
            onChange={(event) => {
              const picked = event.target.files?.[0];
              event.target.value = '';
              if (picked) void restore(picked);
            }}
          />

          <p aria-live="polite" className="text-sm">
            {restored === 'done'
              ? t('backup.restored')
              : restored === 'unreadable'
                ? t('backup.unreadable')
                : ''}
          </p>
        </div>
      </Card>
    </div>
  );
}
