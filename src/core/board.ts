/**
 * The 顯化板. Two zones: `why` holds at most three pictures of the reason, and
 * `process` holds the repeatable 小行動.
 *
 * The cap on `why` tiles and the floor of one `process` tile are the product
 * rule in code: a board that is all outcome is the kind of vision board the
 * evidence is against, so the board cannot be finished without a step on it.
 */
export type BoardZone = 'why' | 'process';

export const BOARD_ZONES = ['why', 'process'] as const;

/** Board colours are design tokens, so a tile can never carry an off-palette colour. */
export const BOARD_COLOURS = ['terracotta', 'honey', 'kraft', 'paper-2'] as const;

export type BoardColour = (typeof BOARD_COLOURS)[number];

export interface BoardItem {
  id: string;
  zone: BoardZone;
  text: string;
  colour: BoardColour;
  /** 什麼時候、在哪裡 — when and where this step happens. Empty on a why tile. */
  whenWhere: string;
  /** Normalised 0–1 inside the zone, so the board survives any screen width. */
  position: { x: number; y: number };
}

export const MAX_WHY_TILES = 3;
export const MIN_PROCESS_TILES = 1;
export const TILE_TEXT_MAX_LENGTH = 80;

export type BoardProblem =
  | { reason: 'tooManyWhy'; limit: number }
  | { reason: 'noProcess'; needed: number }
  | { reason: 'tileEmpty'; id: string }
  | { reason: 'tileTooLong'; id: string; limit: number };

export function tilesIn(items: readonly BoardItem[], zone: BoardZone): BoardItem[] {
  return items.filter((item) => item.zone === zone);
}

/** Everything wrong with a board at once. */
export function validateBoard(items: readonly BoardItem[]): BoardProblem[] {
  const problems: BoardProblem[] = [];

  if (tilesIn(items, 'why').length > MAX_WHY_TILES) {
    problems.push({ reason: 'tooManyWhy', limit: MAX_WHY_TILES });
  }
  if (tilesIn(items, 'process').length < MIN_PROCESS_TILES) {
    problems.push({ reason: 'noProcess', needed: MIN_PROCESS_TILES });
  }

  for (const item of items) {
    const text = item.text.trim();
    if (text.length === 0) problems.push({ reason: 'tileEmpty', id: item.id });
    else if (text.length > TILE_TEXT_MAX_LENGTH) {
      problems.push({ reason: 'tileTooLong', id: item.id, limit: TILE_TEXT_MAX_LENGTH });
    }
  }

  return problems;
}

export function isCompleteBoard(items: readonly BoardItem[]): boolean {
  return validateBoard(items).length === 0;
}

/** Whether another tile fits in this zone. Only `why` is capped. */
export function canAddTile(items: readonly BoardItem[], zone: BoardZone): boolean {
  return zone !== 'why' || tilesIn(items, 'why').length < MAX_WHY_TILES;
}

/** How many more `why` tiles will fit. */
export function whyTilesLeft(items: readonly BoardItem[]): number {
  return Math.max(0, MAX_WHY_TILES - tilesIn(items, 'why').length);
}

export function isBoardColour(value: string): value is BoardColour {
  return (BOARD_COLOURS as readonly string[]).includes(value);
}

export function isBoardZone(value: string): value is BoardZone {
  return (BOARD_ZONES as readonly string[]).includes(value);
}
