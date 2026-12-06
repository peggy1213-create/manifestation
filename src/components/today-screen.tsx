'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button, Card, EmptyState, Highlight } from '@/components/ui';
import { useToday } from '@/components/viewer-time-zone';
import { StartWishSheet } from '@/components/start-wish-sheet';
import { countMarbles, openJarIndex } from '@/core/marbles';
import { nextFreeSlot } from '@/core/slots';
import type { Woop } from '@/core/woop';
import { LOCAL_USER, clientStore } from '@/storage/client';
import type { Locale } from '@/i18n/routing';

interface Row {
  id: string;
  wish: string;
  cue: string;
  action: string;
  inJar: number;
}

/**
 * 今天 — the way in to a jar. One 顯化 is one line, and tapping it opens the
 * main screen. Writing the first one down is the only thing on an empty shelf.
 */
export function TodayScreen({ locale }: { locale: Locale }) {
  const t = useTranslations('today');
  const today = useToday();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [writing, setWriting] = useState(false);
  const [noRoom, setNoRoom] = useState(false);

  const load = useCallback(async (): Promise<Row[]> => {
    const store = clientStore();
    const manifestations = await store.listManifestations(LOCAL_USER);
    return Promise.all(
      manifestations.map(async (record): Promise<Row> => {
        const [marbles, jars] = await Promise.all([
          store.listMarbles(LOCAL_USER, record.id),
          store.listJars(LOCAL_USER, record.id),
        ]);
        const open = openJarIndex(jars.length);
        return {
          id: record.id,
          wish: record.woop.wish,
          cue: record.woop.plan.cue,
          action: record.woop.plan.action,
          inJar: countMarbles(marbles.filter((marble) => marble.jar === open)).total,
        };
      }),
    );
  }, []);

  useEffect(() => {
    let live = true;
    void load().then((next) => {
      if (live) setRows(next);
    });
    return () => {
      live = false;
    };
  }, [load]);

  const start = async (woop: Woop) => {
    const store = clientStore();
    const taken = (await store.listManifestations(LOCAL_USER)).map((record) => record.id);
    const id = nextFreeSlot(taken);
    if (!id) {
      // Every prerendered page is in use. Say so rather than sending someone
      // to a URL that would 404.
      setNoRoom(true);
      setWriting(false);
      return;
    }
    await store.saveManifestation({
      id,
      userId: LOCAL_USER,
      woop,
      steps: [],
      startDate: today,
      createdAt: new Date().toISOString(),
    });
    setWriting(false);
    setRows(await load());
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      {rows === null ? <p className="text-ink/70">{t('loading')}</p> : null}

      {rows?.length === 0 ? (
        <EmptyState
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={<Button onClick={() => setWriting(true)}>{t('emptyAction')}</Button>}
        />
      ) : null}

      {rows && rows.length > 0 ? (
        <>
          <ul className="flex flex-col gap-3">
            {rows.map((row) => (
              <li key={row.id}>
                <Link
                  href={`/${locale}/app/${row.id}/`}
                  className="block rounded-2xl focus-visible:outline-none"
                >
                  <Card title={row.wish} margin>
                    <p className="leading-snug">
                      {t.rich('ifThen', {
                        cue: row.cue,
                        action: row.action,
                        mark: (chunks) => <Highlight>{chunks}</Highlight>,
                      })}
                    </p>
                    <p className="text-ink/70 font-numeric mt-2 text-sm">
                      {t('inJar', { count: row.inJar })}
                    </p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
          <Button variant="secondary" onClick={() => setWriting(true)}>
            {t('another')}
          </Button>
        </>
      ) : null}

      {noRoom ? <p className="text-ink/70 text-sm">{t('noRoom')}</p> : null}

      <StartWishSheet
        open={writing}
        onClose={() => setWriting(false)}
        onStart={(woop) => void start(woop)}
      />
    </div>
  );
}
