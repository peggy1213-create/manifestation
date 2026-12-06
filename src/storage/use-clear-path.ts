'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { IsoDate } from '@/core/date';
import { browserStorage, createLocalStore } from './local';
import { createMemoryStore } from './memory';
import { blankManifestation, statusFor } from './record';
import type { ClearPathStore, KeyValueStorage, Manifestation } from './types';
import { LOCAL_USER } from './user';

/** A new id. `randomUUID` needs a secure context; the fallback is good enough
 * for keys in one person's own browser. */
function newId(): string {
  const uuid = globalThis.crypto?.randomUUID;
  if (typeof uuid === 'function') return uuid.call(globalThis.crypto);
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * The 顯化 on this device.
 *
 * `ready` is false until the first read comes back. Pages wait for it rather
 * than rendering an empty list first: the prerendered HTML has no storage in
 * it, and "you have nothing written down" flashing up in front of someone who
 * has eleven things written down is the worst thing this page could do.
 */
export function useClearPath() {
  const [storage, setStorage] = useState<KeyValueStorage | null>(null);
  const [records, setRecords] = useState<Manifestation[]>([]);
  /** Footprints per 顯化, for the jars on the list. */
  const [footprints, setFootprints] = useState<Record<string, number>>({});
  const [ready, setReady] = useState(false);

  // Storage only exists in the browser, so it is picked up after mount.
  useEffect(() => {
    setStorage(browserStorage());
  }, []);

  const store = useMemo<ClearPathStore>(
    () => (storage ? createLocalStore(storage) : createMemoryStore()),
    [storage],
  );

  const refresh = useCallback(async () => {
    const all = await store.listManifestations(LOCAL_USER);
    const counts = await Promise.all(
      all.map(
        async (record) =>
          [record.id, (await store.listCheckins(LOCAL_USER, record.id)).length] as const,
      ),
    );
    setRecords(all);
    setFootprints(Object.fromEntries(counts));
    setReady(true);
  }, [store]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const save = useCallback(
    async (record: Manifestation) => {
      const next: Manifestation = {
        ...record,
        status: statusFor(record),
        updatedAt: new Date().toISOString(),
      };
      await store.saveManifestation(next);
      await refresh();
      return next;
    },
    [store, refresh],
  );

  /** 放下 — set down on purpose. Nothing is deleted; it can be picked up again. */
  const release = useCallback(
    async (record: Manifestation) => {
      const now = new Date().toISOString();
      await store.saveManifestation({
        ...record,
        status: 'released',
        releasedAt: now,
        updatedAt: now,
      });
      await refresh();
    },
    [store, refresh],
  );

  const pickUpAgain = useCallback(
    async (record: Manifestation) => {
      const picked: Manifestation = { ...record, status: 'draft', releasedAt: null };
      await store.saveManifestation({
        ...picked,
        status: statusFor(picked),
        updatedAt: new Date().toISOString(),
      });
      await refresh();
    },
    [store, refresh],
  );

  const create = useCallback(
    (startDate: IsoDate) =>
      blankManifestation({
        id: newId(),
        userId: LOCAL_USER,
        startDate,
        now: new Date().toISOString(),
      }),
    [],
  );

  return { ready, records, footprints, storage, save, release, pickUpAgain, create, refresh };
}
