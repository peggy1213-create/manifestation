'use client';

import { useMemo } from 'react';
import { buildCycle, type CycleDay } from '@/core/cycle';
import type { Manifestation, ManifestationDraft } from '@/core/manifestation';
import { recordedDates } from '@/core/marble';
import { useToday } from '@/components/viewer-time-zone';
import { useStore, useStoreRevision } from './use-store';

export interface UseManifestations {
  all: Manifestation[];
  /** The one the app opens on: the first 顯化 still being walked. */
  current: Manifestation | null;
  create: (draft: ManifestationDraft) => Manifestation;
  update: (id: string, patch: Partial<ManifestationDraft>) => Manifestation | null;
  remove: (id: string) => void;
}

export function useManifestations(): UseManifestations {
  const store = useStore();
  const revision = useStoreRevision();

  return useMemo(() => {
    const all = store.listManifestations();
    return {
      all,
      current: all.find((record) => record.status === 'active') ?? all[0] ?? null,
      create: (draft) => store.createManifestation(draft),
      update: (id, patch) => store.updateManifestation(id, patch),
      remove: (id) => store.deleteManifestation(id),
    };
    // revision is the dependency that matters: it changes on every write.
    // The store's revision counter is what changes on a write; everything
    // else the memo reads comes from the store itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, revision]);
}

/** The 66-day path of one 顯化, in the viewer's own calendar day. */
export function useCycle(manifestationId: string | null): CycleDay[] {
  const store = useStore();
  const revision = useStoreRevision();
  const today = useToday();

  return useMemo(() => {
    if (!manifestationId) return [];
    const record = store.getManifestation(manifestationId);
    if (!record) return [];
    return buildCycle(record.startDate, today, recordedDates(store.listMarbles(manifestationId)));
    // The store's revision counter is what changes on a write; everything
    // else the memo reads comes from the store itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, revision, manifestationId, today]);
}
