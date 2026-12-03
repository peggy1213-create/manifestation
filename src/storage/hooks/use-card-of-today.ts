'use client';

import { useMemo } from 'react';
import { cardById, type Card, type CardDraw } from '@/core/cards';
import { useToday } from '@/components/viewer-time-zone';
import { useStore, useStoreRevision } from './use-store';

export interface UseCardOfToday {
  card: Card | null;
  draw: CardDraw | null;
  /** The card's copy key: `cards.<id>.title` and `cards.<id>.body`. */
  messageKey: string | null;
  canRedraw: boolean;
  /** Draws the day's card, or returns the one already drawn. */
  drawCard: () => void;
  /** The one swap a day. */
  redraw: () => void;
}

/**
 * One card a day, for the viewer's own calendar day. Pages are prerendered
 * once for the whole world, so "today" can only come from the reader's
 * browser (CLAUDE.md, "Conventions").
 */
export function useCardOfToday(manifestationId: string | null): UseCardOfToday {
  const store = useStore();
  const revision = useStoreRevision();
  const today = useToday();

  return useMemo(() => {
    const draw = manifestationId ? store.cardOfToday(manifestationId, today) : null;
    const card = draw ? cardById(draw.cardId) : null;

    return {
      card,
      draw,
      messageKey: card ? `cards.${card.id}` : null,
      canRedraw: manifestationId ? store.canRedraw(manifestationId, today) : false,
      drawCard: () => {
        if (manifestationId) store.drawCard(manifestationId, today);
      },
      redraw: () => {
        if (manifestationId) store.redrawCard(manifestationId, today);
      },
    };
    // The store's revision counter is what changes on a write; everything
    // else the memo reads comes from the store itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, revision, manifestationId, today]);
}
