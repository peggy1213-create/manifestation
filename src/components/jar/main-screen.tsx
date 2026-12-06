'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useFormatter, useTranslations } from 'next-intl';
import { Button, Card, EmptyState, GraphPaper, Highlight } from '@/components/ui';
import { useToday } from '@/components/viewer-time-zone';
import { writeBackupFile } from '@/components/backup-file';
import { shouldSuggestBackup } from '@/core/backup';
import { toUtcDate } from '@/core/date';
import {
  countMarbles,
  daysWithMarbles,
  isJarFull,
  marbleKinds,
  openJarIndex,
} from '@/core/marbles';
import { LOCAL_USER, clientStore, newId } from '@/storage/client';
import type { Jar as SealedJar, Manifestation, Marble, Preferences } from '@/storage/types';
import type { Locale } from '@/i18n/routing';
import { Jar, type JarMarble } from './jar';
import { Legend } from './legend';
import { RitualSheet, type RitualResult, type RitualStart } from './ritual-sheet';
import { SealSheet } from './seal-sheet';
import { clink } from './clink';
import { prefersReducedMotion } from './motion';

/** Must match the stagger in `.marble-drop` in globals.css. */
const DROP_STAGGER_MS = 150;
const DROP_LENGTH_MS = 620;

interface Loaded {
  manifestation: Manifestation;
  marbles: Marble[];
  jars: SealedJar[];
  preferences: Preferences;
}

/**
 * The main screen: the wish at the top, the jar in the middle, and one button.
 *
 * Everything is read in the browser (CLAUDE.md, "MVP shape"), so the first
 * render has no data and shows the jar's own quiet waiting state rather than a
 * spinner. Marbles reload from localStorage, which is what makes them survive a
 * refresh.
 */
export function MainScreen({ id, locale }: { id: string; locale: Locale }) {
  const t = useTranslations('jar');
  const format = useFormatter();
  const today = useToday();

  const [data, setData] = useState<Loaded | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [ritual, setRitual] = useState<RitualStart | null>(null);
  const [sealing, setSealing] = useState(false);
  const [dropping, setDropping] = useState<readonly string[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  const load = useCallback(async (): Promise<Loaded | null> => {
    const store = clientStore();
    const manifestation = await store.getManifestation(LOCAL_USER, id);
    if (!manifestation) return null;
    const [marbles, jars, preferences] = await Promise.all([
      store.listMarbles(LOCAL_USER, id),
      store.listJars(LOCAL_USER, id),
      store.getPreferences(LOCAL_USER),
    ]);
    return { manifestation, marbles, jars, preferences };
  }, [id]);

  useEffect(() => {
    let live = true;
    void load().then((next) => {
      if (!live) return;
      setData(next);
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, [load]);

  useEffect(
    () => () => {
      for (const timer of timers.current) window.clearTimeout(timer);
    },
    [],
  );

  const after = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, prefersReducedMotion() ? 0 : ms));
  };

  if (!loaded) {
    return <p className="text-ink/70">{t('loading')}</p>;
  }

  if (!data) {
    return (
      <EmptyState
        title={t('notHere')}
        body={t('notHereBody')}
        action={
          <Link href={`/${locale}/`} className="text-terracotta-strong underline">
            {t('notHereAction')}
          </Link>
        }
      />
    );
  }

  const { manifestation, marbles, jars, preferences } = data;
  const openIndex = openJarIndex(jars.length);
  const openMarbles = marbles.filter((marble) => marble.jar === openIndex);
  const counts = countMarbles(openMarbles);
  const full = isJarFull(counts.total);
  const steps =
    manifestation.steps.length > 0 ? manifestation.steps : [manifestation.woop.plan.action];

  const kindOf = (marble: Marble) => t(`legend.${marble.kind}`);
  const dateOf = (marble: Marble) =>
    format.dateTime(toUtcDate(marble.date), {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
    });

  const jarMarbles: JarMarble[] = openMarbles.map((marble) => ({
    id: marble.id,
    kind: marble.kind,
    hasNote: marble.note.length > 0,
    label: marble.note
      ? t('marble.labelWithNote', {
          date: dateOf(marble),
          kind: kindOf(marble),
          note: marble.note,
        })
      : t('marble.label', { date: dateOf(marble), kind: kindOf(marble) }),
  }));

  // Only the kinds that are actually in there: "0 次演練" is a kind of
  // scoreboard, and this line is meant to read like a sentence.
  const countsLine =
    counts.total === 0
      ? t('countsEmpty')
      : t('counts', {
          total: counts.total,
          parts: marbleKinds
            .filter((kind) => counts[kind] > 0)
            .map((kind) => t(`countsPart.${kind}`, { count: counts[kind] }))
            .join(t('countsSeparator')),
        });

  const selected = openMarbles.find((marble) => marble.id === selectedId) ?? null;

  const backupState = {
    daysWithMarbles: daysWithMarbles(marbles),
    cardSeenOn: preferences.backupCardSeenOn,
    lastBackupOn: preferences.lastBackupOn,
  };

  const savePreferences = async (change: Partial<Preferences>) => {
    const store = clientStore();
    const next: Preferences = { ...preferences, ...change };
    await store.savePreferences(next);
    setData((current) => (current ? { ...current, preferences: next } : current));
  };

  /** Puts the ritual's marbles in the jar, then lets them fall one at a time. */
  const drop = async (result: RitualResult) => {
    setRitual(null);
    const store = clientStore();
    const stamp = new Date().toISOString();
    const base = {
      userId: LOCAL_USER,
      manifestationId: id,
      jar: openIndex,
      date: today,
      createdAt: stamp,
      steps: [] as readonly string[],
      note: '',
    };

    const earned: Marble[] = [];
    if (result.practice) earned.push({ ...base, id: newId('mb'), kind: 'practice' });
    if (result.promise) {
      earned.push({ ...base, id: newId('mb'), kind: 'promise', steps: result.steps });
    }
    if (earned.length === 0) return;

    // The note belongs to the promise if there is one, otherwise to the card.
    const last = earned[earned.length - 1]!;
    last.note = result.note;

    await store.addMarbles(earned);
    const next = await load();
    if (!next) return;
    setData(next);
    setSelectedId(null);
    setDropping(earned.map((marble) => marble.id));

    const total = counts.total + earned.length;
    setAnnouncement(t('dropped', { count: earned.length, total }));

    if (preferences.sound) {
      earned.forEach((_, index) => clink(index * DROP_STAGGER_MS));
    }

    const settled = (earned.length - 1) * DROP_STAGGER_MS + DROP_LENGTH_MS;
    after(settled, () => setDropping([]));
    if (isJarFull(total)) after(settled + 200, () => setSealing(true));
  };

  const seal = async (label: string) => {
    const store = clientStore();
    await store.sealJar({
      id: newId('jar'),
      userId: LOCAL_USER,
      manifestationId: id,
      index: openIndex,
      label,
      sealedOn: today,
    });
    setSealing(false);
    setSelectedId(null);
    const next = await load();
    if (next) setData(next);
    setAnnouncement(t('sealed', { jar: openIndex }));
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-terracotta text-2xl leading-snug font-bold">
          {manifestation.woop.wish}
        </h1>
        <p className="text-lg leading-snug">
          {t.rich('ifThen', {
            cue: manifestation.woop.plan.cue,
            action: manifestation.woop.plan.action,
            mark: (chunks) => <Highlight>{chunks}</Highlight>,
          })}
        </p>
      </header>

      {/* The jar runs edge to edge on a phone: it is the screen, and the extra
          width is what makes each marble big enough to tap. */}
      <GraphPaper className="border-kraft/40 -mx-5 border-y py-4 sm:mx-0 sm:rounded-2xl sm:border sm:px-2">
        <Jar
          marbles={jarMarbles}
          label={countsLine}
          dropping={dropping}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </GraphPaper>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="flex flex-col gap-4">
        <p className="font-numeric">{countsLine}</p>
        <Legend />
        <p className="text-ink/70 text-sm">{t('promiseLine')}</p>
      </div>

      {/* The marble's own button already carries its date, kind and note as its
          name, so this is the same thing for eyes only — announcing it twice
          would make every marble read as two. */}
      {selected ? (
        <div aria-hidden>
          <Card
            title={`${dateOf(selected)} · ${kindOf(selected)}`}
            caption={selected.steps.length > 0 ? selected.steps.join('、') : undefined}
          >
            {selected.note ? (
              <p>{selected.note}</p>
            ) : (
              <p className="text-ink/70">{t('marble.noNote')}</p>
            )}
          </Card>
        </div>
      ) : null}

      {full ? (
        <div className="flex flex-col gap-2">
          <Button block onClick={() => setSealing(true)}>
            {t('seal.confirmShort')}
          </Button>
          <p className="text-ink/70 text-sm">{t('fullBody')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Button block onClick={() => setRitual('practice')}>
            {t('start')}
          </Button>
          <Button block variant="secondary" onClick={() => setRitual('promise')}>
            {t('shortcut')}
          </Button>
        </div>
      )}

      {shouldSuggestBackup(backupState) ? (
        <Card title={t('backup.title')} caption={t('backup.body')}>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={async () => {
                const store = clientStore();
                await writeBackupFile(store, LOCAL_USER);
                await savePreferences({ backupCardSeenOn: today, lastBackupOn: today });
              }}
            >
              {t('backup.action')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => void savePreferences({ backupCardSeenOn: today })}
            >
              {t('backup.dismiss')}
            </Button>
          </div>
        </Card>
      ) : null}

      <RitualSheet
        open={ritual !== null}
        start={ritual ?? 'practice'}
        woop={manifestation.woop}
        steps={steps}
        onClose={() => setRitual(null)}
        onDone={(result) => void drop(result)}
      />

      <SealSheet
        open={sealing}
        jarIndex={openIndex}
        onClose={() => setSealing(false)}
        onSeal={(label) => void seal(label)}
      />
    </div>
  );
}
