import type { Woop } from './woop';

/**
 * 顯化板 tiles. Three kinds, and the proportions are a product rule rather
 * than a layout choice: the repeatable steps get most of the board, the
 * reasons sit beside them, and there is at most one picture of the outcome
 * (CLAUDE.md, "Process over outcome").
 */
export type TileKind = 'why' | 'process' | 'outcome';

export interface BoardTile {
  id: string;
  kind: TileKind;
  /** The person's own words. Nothing here is written for them. */
  text: string;
  caption?: string;
}

export interface Board {
  tiles: BoardTile[];
}

export const emptyBoard: Board = { tiles: [] };

function of(board: Board | undefined, kind: TileKind): BoardTile[] {
  return (board?.tiles ?? []).filter((tile) => tile.kind === kind && tile.text.trim().length > 0);
}

/** 為什麼 — why this matters to them. */
export function whyTiles(board?: Board): BoardTile[] {
  return of(board, 'why');
}

/** 過程 — the small steps they can repeat. */
export function processTiles(board?: Board): BoardTile[] {
  return of(board, 'process');
}

/** One picture of how it turns out, or none. */
export function outcomeTile(board?: Board): BoardTile | null {
  return of(board, 'outcome')[0] ?? null;
}

/**
 * A board that has not been arranged yet still has to be rehearsable, so the
 * WOOP the person already wrote stands in: the outcome they pictured is the
 * reason, and the 就 half of their if-then plan is the one step they have.
 */
export function boardOrWoop(woop: Woop, board?: Board): Board {
  const why = whyTiles(board);
  const process = processTiles(board);
  const outcome = outcomeTile(board);

  return {
    tiles: [
      ...(why.length > 0 ? why : [{ id: 'woop-why', kind: 'why' as const, text: woop.outcome }]),
      ...(process.length > 0
        ? process
        : [{ id: 'woop-process', kind: 'process' as const, text: woop.plan.action }]),
      ...(outcome ? [outcome] : []),
    ],
  };
}
