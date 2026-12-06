'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Tile } from '@/components/ui';
import type { BoardTile } from '@/core/board';

/**
 * One tile as it sits on the board, with the four things that can be done to
 * it. Removing asks once in place rather than in a dialog: a tile is one line
 * of someone's own writing, and a modal over a board of them is heavier than
 * the loss.
 */
export function BoardTileCard({
  tile,
  index,
  canMoveUp,
  canMoveDown,
  onEdit,
  onMove,
  onRemove,
}: {
  tile: BoardTile;
  /** 1-based step number. Sensory tiles are not a sequence, so they get none. */
  index?: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onEdit: () => void;
  onMove: (direction: 'up' | 'down') => void;
  onRemove: () => void;
}) {
  const t = useTranslations('board.tile');
  const [confirming, setConfirming] = useState(false);

  const action =
    'min-h-11 min-w-11 cursor-pointer rounded-xl px-2 text-sm underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <Tile
      label={tile.text}
      caption={tile.when || undefined}
      index={index}
      colour={tile.colour}
      actions={
        confirming ? (
          <>
            <button type="button" className={`${action} font-bold`} onClick={onRemove}>
              {t('removeConfirm')}
            </button>
            <button type="button" className={action} onClick={() => setConfirming(false)}>
              {t('keep')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className={action} onClick={onEdit}>
              {t('edit')}
            </button>
            <button
              type="button"
              className={action}
              disabled={!canMoveUp}
              aria-label={t('moveUpOf', { text: tile.text })}
              onClick={() => onMove('up')}
            >
              <span aria-hidden>↑</span>
            </button>
            <button
              type="button"
              className={action}
              disabled={!canMoveDown}
              aria-label={t('moveDownOf', { text: tile.text })}
              onClick={() => onMove('down')}
            >
              <span aria-hidden>↓</span>
            </button>
            <button type="button" className={action} onClick={() => setConfirming(true)}>
              {t('remove')}
            </button>
          </>
        )
      }
    />
  );
}
