'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useFormatter, useTranslations } from 'next-intl';
import { Button, EmptyState } from '@/components/ui';
import { StartWishSheet } from '@/components/start-wish-sheet';
import { useToday } from '@/components/viewer-time-zone';
import { toUtcDate } from '@/core/date';
import { countMarbles, marbleKinds, openJarIndex, type MarbleCounts } from '@/core/marbles';
import { nextFreeSlot } from '@/core/slots';
import type { Woop } from '@/core/woop';
import { LOCAL_USER, clientStore } from '@/storage/client';
import type { Marble } from '@/storage/types';
import type { Locale } from '@/i18n/routing';
import { Jar, type JarMarble } from '@/components/jar/jar';

interface ShelfJar {
  key: string;
  manifestationId: string;
  wish: string;
  index: number;
  /** null while the jar is still open. */
  label: string | null;
  sealedOn: string | null;
  marbles: JarMarble[];
  counts: MarbleCounts;
}

/**
 * 罐子架 — every jar there has been. Sealed jars keep their label and their
 * marbles exactly as they were; the open one is a way back to its main screen.
 * Nothing on this shelf can be emptied.
 */
export function ShelfScreen({ locale }: { locale: Locale }) {
  const t = useTranslations('jars');
  const tJar = useTranslations('jar');
  const format = useFormatter();
  const today = useToday();
  const [jars, setJars] = useState<ShelfJar[] | null>(null);
  const [writing, setWriting] = useState(false);

  const describe = useCallback(
    (marble: Marble): JarMarble => ({
      id: marble.id,
      kind: marble.kind,
      hasNote: marble.note.length > 0,
      label: tJar('marble.label', {
        date: format.dateTime(toUtcDate(marble.date), {
          timeZone: 'UTC',
          month: 'long',
          day: 'numeric',
        }),
        kind: tJar(`legend.${marble.kind}`),
      }),
    }),
    [format, tJar],
  );

  const countsParts = (counts: MarbleCounts) =>
    marbleKinds
      .filter((kind) => counts[kind] > 0)
      .map((kind) => tJar(`countsPart.${kind}`, { count: counts[kind] }))
      .join(tJar('countsSeparator'));

  const load = useCallback(async (): Promise<ShelfJar[]> => {
    const store = clientStore();
    const manifestations = await store.listManifestations(LOCAL_USER);
    const shelf: ShelfJar[] = [];

    for (const record of manifestations) {
      const [marbles, sealed] = await Promise.all([
        store.listMarbles(LOCAL_USER, record.id),
        store.listJars(LOCAL_USER, record.id),
      ]);
      const inJar = (index: number) => marbles.filter((marble) => marble.jar === index);

      for (const jar of sealed) {
        const held = inJar(jar.index);
        shelf.push({
          key: jar.id,
          manifestationId: record.id,
          wish: record.woop.wish,
          index: jar.index,
          label: jar.label,
          sealedOn: jar.sealedOn,
          marbles: held.map(describe),
          counts: countMarbles(held),
        });
      }

      const open = openJarIndex(sealed.length);
      const held = inJar(open);
      shelf.push({
        key: `${record.id}-open`,
        manifestationId: record.id,
        wish: record.woop.wish,
        index: open,
        label: null,
        sealedOn: null,
        marbles: held.map(describe),
        counts: countMarbles(held),
      });
    }

    return shelf;
  }, [describe]);

  useEffect(() => {
    let live = true;
    void load().then((next) => {
      if (live) setJars(next);
    });
    return () => {
      live = false;
    };
  }, [load]);

  const start = async (woop: Woop) => {
    const store = clientStore();
    const taken = (await store.listManifestations(LOCAL_USER)).map((record) => record.id);
    const id = nextFreeSlot(taken);
    setWriting(false);
    if (!id) return;
    await store.saveManifestation({
      id,
      userId: LOCAL_USER,
      woop,
      steps: [],
      startDate: today,
      createdAt: new Date().toISOString(),
    });
    setJars(await load());
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      {jars === null ? <p className="text-ink/70">{t('loading')}</p> : null}

      {jars?.length === 0 ? (
        <EmptyState
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={<Button onClick={() => setWriting(true)}>{t('emptyAction')}</Button>}
        />
      ) : null}

      {jars && jars.length > 0 ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6">
          {jars.map((jar) => (
            <li key={jar.key} className="flex flex-col gap-2">
              <Jar
                marbles={jar.marbles}
                sealed={jar.sealedOn !== null}
                label={
                  jar.counts.total === 0
                    ? tJar('countsEmpty')
                    : tJar('counts', { total: jar.counts.total, parts: countsParts(jar.counts) })
                }
              />
              <p className="leading-snug font-bold">
                {jar.label && jar.label.length > 0 ? jar.label : t('unnamed', { jar: jar.index })}
              </p>
              <p className="text-ink/70 font-numeric text-sm">
                {t('held', { count: jar.counts.total })}
              </p>
              {jar.sealedOn ? (
                <p className="text-ink/70 font-numeric text-sm">
                  {t('sealedOn', {
                    date: format.dateTime(toUtcDate(jar.sealedOn), {
                      timeZone: 'UTC',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    }),
                  })}
                </p>
              ) : (
                <Link
                  href={`/${locale}/app/${jar.manifestationId}/`}
                  className="text-terracotta-strong text-sm underline"
                >
                  {t('openJar')}
                </Link>
              )}
              <p className="text-ink/70 text-sm">{jar.wish}</p>
            </li>
          ))}
        </ul>
      ) : null}

      <StartWishSheet
        open={writing}
        onClose={() => setWriting(false)}
        onStart={(woop) => void start(woop)}
      />
    </div>
  );
}
