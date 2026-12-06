'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button, Card } from '@/components/ui';
import { browserStorage, exportSnapshot, importSnapshot } from '@/storage/local';
import { useClearPath } from '@/storage/use-clear-path';
import { appPaths } from './paths';

type Result = { kind: 'read'; wishes: number; footprints: number } | { kind: 'bad' } | null;

/**
 * Keeping a copy is the other half of "private by default": nothing is on a
 * server, so nothing is on a server to restore from either. The file is plain
 * JSON, written and read here in the browser.
 */
export function Backup() {
  const t = useTranslations('backup');
  const locale = useLocale();
  const { ready, records, refresh } = useClearPath();
  const [result, setResult] = useState<Result>(null);
  const file = useRef<HTMLInputElement>(null);
  const url = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (url.current) URL.revokeObjectURL(url.current);
    },
    [],
  );

  function download() {
    const storage = browserStorage();
    if (!storage) return;
    const blob = new Blob([exportSnapshot(storage)], { type: 'application/json' });
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url.current;
    link.download = `clearpath-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
  }

  async function restore(chosen: File) {
    const storage = browserStorage();
    if (!storage) return;
    const read = importSnapshot(storage, await chosen.text());
    if (!read) {
      setResult({ kind: 'bad' });
      return;
    }
    setResult({ kind: 'read', wishes: read.manifestations, footprints: read.checkins });
    await refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      <Card title={t('exportTitle')} caption={t('exportBody')}>
        <Button onClick={download} disabled={!ready || records.length === 0}>
          {t('exportAction')}
        </Button>
        {ready && records.length === 0 ? (
          <p className="text-ink/70 mt-2 text-sm">{t('nothingYet')}</p>
        ) : null}
      </Card>

      <Card title={t('importTitle')} caption={t('importBody')}>
        <Button onClick={() => file.current?.click()}>{t('importAction')}</Button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label={t('importAction')}
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = '';
            if (chosen) void restore(chosen);
          }}
        />
        <p aria-live="polite" className="mt-3 text-sm">
          {result?.kind === 'read'
            ? t('imported', { wishes: result.wishes, footprints: result.footprints })
            : result?.kind === 'bad'
              ? t('badFile')
              : null}
        </p>
      </Card>

      <Link href={appPaths.list(locale)} className="text-terracotta-strong underline">
        {t('back')}
      </Link>
    </div>
  );
}
