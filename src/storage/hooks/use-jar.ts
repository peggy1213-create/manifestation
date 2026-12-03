'use client';

import { useMemo } from 'react';
import { JAR_CAPACITY, needsLabel, type Jar } from '@/core/jar';
import type { Marble, MarbleInput } from '@/core/marble';
import { openKindsOn } from '@/core/marble';
import { marblePositions, type MarblePosition } from '@/core/placement';
import { useToday } from '@/components/viewer-time-zone';
import type { AddMarbleResult } from '../store';
import type { StoredJar } from '../schema';
import { useStore, useStoreRevision } from './use-store';

export interface UseJar {
  /** The jar being filled, or null before the first marble. */
  jar: Jar | null;
  /** Where each marble in that jar sits, same order as `jar.marbles`. */
  positions: MarblePosition[];
  /** Every marble of this 顯化, across every jar. */
  marbles: Marble[];
  room: number;
  /** True when the jar is full and waiting for a label. */
  awaitingLabel: boolean;
  /** Which marble kinds today can still take. */
  openKinds: ReturnType<typeof openKindsOn>;
  add: (input: MarbleInput) => AddMarbleResult;
  /** Records a marble for the viewer's own today. */
  addToday: (input: Omit<MarbleInput, 'date'>) => AddMarbleResult;
  label: (jarId: string, label: string) => void;
}

export function useJar(manifestationId: string | null): UseJar {
  const store = useStore();
  const revision = useStoreRevision();
  const today = useToday();

  return useMemo(() => {
    const marbles = manifestationId ? store.listMarbles(manifestationId) : [];
    const jar = manifestationId ? store.currentJar(manifestationId) : null;

    return {
      jar,
      positions: marblePositions(jar?.marbles.length ?? 0),
      marbles,
      room: JAR_CAPACITY - (jar?.marbles.length ?? 0),
      awaitingLabel: jar ? needsLabel(jar) : false,
      openKinds: openKindsOn(marbles, today),
      add: (input) =>
        manifestationId
          ? store.addMarble({ manifestationId, ...input })
          : { status: 'unknownManifestation' },
      addToday: (input) =>
        manifestationId
          ? store.addMarble({ manifestationId, date: today, ...input })
          : { status: 'unknownManifestation' },
      label: (jarId, text) => {
        if (manifestationId) store.labelJar(manifestationId, jarId, text);
      },
    };
    // The store's revision counter is what changes on a write; everything
    // else the memo reads comes from the store itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, revision, manifestationId, today]);
}

export interface UseShelf {
  /** Sealed jars, oldest first. Every one of them is finished, not a score. */
  jars: StoredJar[];
  marbleCount: number;
}

/** The shelf: one 顯化's sealed jars, or every sealed jar when given no id. */
export function useShelf(manifestationId?: string): UseShelf {
  const store = useStore();
  const revision = useStoreRevision();

  return useMemo(() => {
    const jars = store.shelfJars(manifestationId);
    return {
      jars,
      marbleCount: jars.reduce((total, jar) => total + jar.marbles.length, 0),
    };
    // The store's revision counter is what changes on a write; everything
    // else the memo reads comes from the store itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, revision, manifestationId]);
}
