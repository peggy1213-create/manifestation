'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { IsoDate } from '@/core/date';
import { LOCAL_USER, marbleId, newId } from '@/core/ids';
import { marbleKinds, type Marble, type MarbleKind } from '@/core/jar';
import type { Woop } from '@/core/woop';
import { parseBackup, type ParseResult } from '@/storage/backup';
import { browserStorage, createLocalStore } from '@/storage/local';
import { createMemoryStore } from '@/storage/memory';
import {
  defaultSettings,
  type Backup,
  type Checkin,
  type ClearPathStore,
  type Manifestation,
  type Settings,
} from '@/storage/types';
import { useToday } from '@/components/viewer-time-zone';

/**
 * The practice, as the browser holds it.
 *
 * Everything is read from localStorage after mount, never during the render
 * that has to match the prerendered HTML: the pages are built once and served
 * worldwide, so the first paint cannot know whether anyone has a 顯化 yet.
 * `ready` is how a page tells "nothing written down" apart from "not read yet"
 * — without it every returning person sees the empty state flash first.
 */
export interface Practice {
  ready: boolean;
  /** The 顯化 being practised now: the most recently written one. */
  current: Manifestation | null;
  /** Every 顯化, newest first — the shelf. */
  all: Manifestation[];
  /** Marbles of the current 顯化. */
  marbles: Marble[];
  checkins: Checkin[];
  settings: Settings;
  /** The calendar day it is where the reader is. */
  today: IsoDate;
  start(woop: Woop, startDate?: IsoDate): Promise<string>;
  /** Drops a marble in, or takes that same one back out. */
  toggleMarble(kind: MarbleKind, note?: string): Promise<void>;
  /**
   * Today, as the person just described it: the kinds they did, and one note.
   * Kinds they left unticked are taken back out, so the sheet can be reopened
   * and corrected rather than only added to.
   */
  recordToday(kinds: readonly MarbleKind[], note: string): Promise<void>;
  /** What is already recorded for today, for reopening the sheet. */
  todayKinds: MarbleKind[];
  todayNote: string;
  marblesOf(manifestationId: string): Marble[];
  updateSettings(next: Settings): Promise<void>;
  exportBackup(): Promise<Backup>;
  restoreBackup(raw: string): Promise<ParseResult>;
  deleteEverything(): Promise<void>;
}

const PracticeContext = createContext<Practice | null>(null);

export function usePractice(): Practice {
  const practice = useContext(PracticeContext);
  if (!practice) throw new Error('usePractice must be used inside <PracticeProvider>');
  return practice;
}

export function PracticeProvider({ children }: { children: ReactNode }) {
  const today = useToday();
  const [ready, setReady] = useState(false);
  const [manifestations, setManifestations] = useState<Manifestation[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [settings, setSettings] = useState<Settings>(defaultSettings);

  // The store is built once. On a server render, and in a browser that refuses
  // localStorage, it is an in-memory store: the app still works for the
  // session, it just forgets. Better than a blank page in private mode.
  const store = useRef<ClearPathStore>(null);
  if (store.current === null) {
    const storage = typeof window === 'undefined' ? null : browserStorage();
    store.current = storage ? createLocalStore(storage) : createMemoryStore();
  }

  const reload = useCallback(async () => {
    const api = store.current;
    if (!api) return;
    const records = await api.listManifestations(LOCAL_USER);
    const newestFirst = [...records].reverse();
    const everyCheckin = (
      await Promise.all(records.map((record) => api.listCheckins(LOCAL_USER, record.id)))
    ).flat();
    setManifestations(newestFirst);
    setCheckins(everyCheckin);
    setSettings(await api.readSettings(LOCAL_USER));
  }, []);

  useEffect(() => {
    void reload().finally(() => setReady(true));
  }, [reload]);

  const current = manifestations[0] ?? null;

  const marblesOf = useCallback(
    (manifestationId: string): Marble[] =>
      checkins
        .filter((record) => record.manifestationId === manifestationId)
        .map((record) => ({ date: record.date, kind: record.kind })),
    [checkins],
  );

  const todayRecords = useMemo(
    () => checkins.filter((record) => record.manifestationId === current?.id && record.date === today),
    [checkins, current?.id, today],
  );

  const value = useMemo<Practice>(() => {
    const api = store.current;

    return {
      todayKinds: todayRecords.map((record) => record.kind),
      todayNote: todayRecords.find((record) => record.note.length > 0)?.note ?? '',

      async recordToday(kinds, note) {
        if (!current || !api) return;
        for (const kind of marbleKinds) {
          const id = marbleId(current.id, today, kind);
          const existing = todayRecords.find((record) => record.kind === kind);
          if (kinds.includes(kind)) {
            await api.recordCheckin({
              id,
              userId: LOCAL_USER,
              manifestationId: current.id,
              date: today,
              kind,
              note,
            });
          } else if (existing) {
            await api.removeCheckin(LOCAL_USER, id);
          }
        }
        await reload();
      },

      ready,
      current,
      all: manifestations,
      marbles: current ? marblesOf(current.id) : [],
      checkins,
      settings,
      today,

      async start(woop, startDate = today) {
        const record: Manifestation = {
          id: newId(),
          userId: LOCAL_USER,
          woop,
          startDate,
          createdAt: new Date().toISOString(),
        };
        await api?.saveManifestation(record);
        await reload();
        return record.id;
      },

      async toggleMarble(kind, note = '') {
        if (!current || !api) return;
        const id = marbleId(current.id, today, kind);
        const already = checkins.some((record) => record.id === id);
        if (already) await api.removeCheckin(LOCAL_USER, id);
        else {
          await api.recordCheckin({
            id,
            userId: LOCAL_USER,
            manifestationId: current.id,
            date: today,
            kind,
            note,
          });
        }
        await reload();
      },

      marblesOf,

      async updateSettings(next) {
        await api?.saveSettings(LOCAL_USER, next);
        setSettings(next);
      },

      async exportBackup() {
        return (
          (await api?.exportAll(LOCAL_USER)) ?? {
            app: 'clearpath',
            version: 1,
            exportedAt: new Date().toISOString(),
            manifestations: [],
            checkins: [],
            settings,
          }
        );
      },

      async restoreBackup(raw) {
        const result = parseBackup(raw, LOCAL_USER);
        if (result.ok) {
          await api?.importAll(LOCAL_USER, result.backup);
          await reload();
        }
        return result;
      },

      async deleteEverything() {
        await api?.deleteEverything(LOCAL_USER);
        await reload();
      },
    };
  }, [ready, current, manifestations, checkins, settings, today, todayRecords, marblesOf, reload]);

  return <PracticeContext.Provider value={value}>{children}</PracticeContext.Provider>;
}
