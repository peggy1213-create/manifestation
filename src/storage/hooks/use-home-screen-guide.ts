'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  readHomeScreenEnvironment,
  shouldShowHomeScreenGuide,
  type HomeScreenEnvironment,
} from '../home-screen';
import { useStore, useStoreRevision } from './use-store';

export interface UseHomeScreenGuide {
  /** True on iOS Safari, outside the Home Screen app, and only the first time. */
  show: boolean;
  dismiss: () => void;
}

/**
 * The one-time 加入主畫面 note. The environment is read after mount: the
 * prerendered HTML cannot know which browser will open it, and rendering the
 * guide on the server would flash it at everyone.
 */
export function useHomeScreenGuide(): UseHomeScreenGuide {
  const store = useStore();
  const revision = useStoreRevision();
  const [environment, setEnvironment] = useState<HomeScreenEnvironment | null>(null);

  useEffect(() => {
    setEnvironment(readHomeScreenEnvironment());
  }, []);

  return useMemo(
    () => ({
      show: shouldShowHomeScreenGuide(environment, store.preferences()),
      dismiss: () => store.markHomeScreenGuideSeen(),
    }),
    // The store's revision counter is what changes on a write; everything
    // else the memo reads comes from the store itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, revision, environment],
  );
}
