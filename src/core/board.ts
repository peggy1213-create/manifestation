import type { Woop } from './woop';

/**
 * 顯化板 — the board model.
 *
 * Process first (CLAUDE.md): the board is a list of word tiles, and the zone
 * that holds the repeatable 小行動 is the one with no cap and the most room.
 * The sensory zone is capped at three, because a board that is mostly outcome
 * pictures is the kind of vision board the evidence does not support.
 *
 * There is deliberately no date, deadline or remaining-days field anywhere in
 * this model: nothing on the board counts down.
 */

/**
 * The route id that means "the 顯化 I am working on in this browser".
 *
 * This deploy is a static export with no server (CLAUDE.md, "MVP shape"), so
 * `/app/[id]/board` can only be prerendered for ids the build knows, and ids
 * are made in the browser. One sentinel is prerendered and resolved against
 * local storage on the client; once there is a Worker in front of D1, real ids
 * render on the same route with no change here.
 */
export const CURRENT_MANIFESTATION_ID = 'current';

/** The two zones that hold tiles. 擋住我的 and 足跡 are not tiles. */
export type Zone = 'process' | 'why';

export const zones: readonly Zone[] = ['process', 'why'];

/** Tile colours, named for the design tokens they map to. */
export const tileColours = ['terracotta', 'honey', 'kraft', 'paper'] as const;

export type TileColour = (typeof tileColours)[number];

export const defaultTileColour: TileColour = 'terracotta';

export interface BoardTile {
  id: string;
  zone: Zone;
  /** The words on the tile. A 小行動 in 過程, one sensory detail in 為什麼. */
  text: string;
  /**
   * 什麼時候、在哪裡 — the cue that carries the step. Process tiles only: an
   * if-then plan needs a situation, not just an intention.
   */
  when: string;
  colour: TileColour;
}

export interface Board {
  userId: string;
  manifestationId: string;
  /** Every zone's tiles in one list; order within a zone is the board order. */
  tiles: BoardTile[];
  /** 不在我掌控內的 — one line, named so it can be set down and left there. */
  outOfMyHands: string;
}

/** 為什麼 holds at most three sensory tiles. */
export const WHY_MAX_TILES = 3;

export const TILE_TEXT_MAX_LENGTH = 80;
export const TILE_WHEN_MAX_LENGTH = 60;
export const OUT_OF_MY_HANDS_MAX_LENGTH = 120;

export function emptyBoard(userId: string, manifestationId: string): Board {
  return { userId, manifestationId, tiles: [], outOfMyHands: '' };
}

export function tilesIn(board: Board, zone: Zone): BoardTile[] {
  return board.tiles.filter((tile) => tile.zone === zone);
}

/** A zone with room for one more tile. Only 為什麼 ever runs out. */
export function canAddTile(board: Board, zone: Zone): boolean {
  return zone !== 'why' || tilesIn(board, 'why').length < WHY_MAX_TILES;
}

export type TileField = 'text' | 'when';

export interface TileProblem {
  field: TileField;
  reason: 'empty' | 'tooLong';
}

/** What a tile draft is a colour short of. `when` is optional everywhere. */
export function validateTile(draft: Pick<BoardTile, 'text' | 'when'>): TileProblem[] {
  const problems: TileProblem[] = [];
  const text = draft.text.trim();
  if (text.length === 0) problems.push({ field: 'text', reason: 'empty' });
  else if (text.length > TILE_TEXT_MAX_LENGTH) problems.push({ field: 'text', reason: 'tooLong' });
  if (draft.when.trim().length > TILE_WHEN_MAX_LENGTH) {
    problems.push({ field: 'when', reason: 'tooLong' });
  }
  return problems;
}

export interface TileDraft {
  zone: Zone;
  text: string;
  when?: string;
  colour?: TileColour;
}

/**
 * The board with one more tile. Guardrails are the point of going through
 * here: a full zone or an empty tile throws rather than being written, so no
 * caller can put the board into a state the rules forbid.
 */
export function addTile(board: Board, id: string, draft: TileDraft): Board {
  const tile = normaliseTile({
    id,
    zone: draft.zone,
    text: draft.text,
    when: draft.zone === 'process' ? (draft.when ?? '') : '',
    colour: draft.colour ?? defaultTileColour,
  });

  if (!canAddTile(board, tile.zone)) {
    throw new RangeError(`Zone is full: ${tile.zone}`);
  }
  const problems = validateTile(tile);
  if (problems.length > 0) throw new RangeError(`Tile is not ready: ${problems[0]?.field}`);

  return { ...board, tiles: [...board.tiles, tile] };
}

/** Changed text, cue or colour. The zone a tile lives in never changes. */
export function updateTile(
  board: Board,
  id: string,
  patch: Partial<Pick<BoardTile, 'text' | 'when' | 'colour'>>,
): Board {
  return {
    ...board,
    tiles: board.tiles.map((tile) => {
      if (tile.id !== id) return tile;
      const next = normaliseTile({ ...tile, ...patch });
      const problems = validateTile(next);
      if (problems.length > 0) throw new RangeError(`Tile is not ready: ${problems[0]?.field}`);
      // A sensory tile has no cue to keep.
      return next.zone === 'process' ? next : { ...next, when: '' };
    }),
  };
}

export function removeTile(board: Board, id: string): Board {
  return { ...board, tiles: board.tiles.filter((tile) => tile.id !== id) };
}

/**
 * One place up or down *within its own zone*: the board is one list, so moving
 * by raw index would walk a tile out of 過程 and into 為什麼. At either end the
 * board comes back unchanged, which is also what the disabled button shows.
 */
export function moveTile(board: Board, id: string, direction: 'up' | 'down'): Board {
  const tile = board.tiles.find((candidate) => candidate.id === id);
  if (!tile) return board;

  const positions = board.tiles.flatMap((candidate, index) =>
    candidate.zone === tile.zone ? [index] : [],
  );
  const at = positions.indexOf(board.tiles.indexOf(tile));
  const swapWith = positions[direction === 'up' ? at - 1 : at + 1];
  if (swapWith === undefined) return board;

  const tiles = [...board.tiles];
  const here = positions[at] as number;
  [tiles[here], tiles[swapWith]] = [tiles[swapWith] as BoardTile, tiles[here] as BoardTile];
  return { ...board, tiles };
}

/** One line, and the field that writes it carries the same maxLength. */
export function setOutOfMyHands(board: Board, line: string): Board {
  return { ...board, outOfMyHands: line.slice(0, OUT_OF_MY_HANDS_MAX_LENGTH) };
}

export interface TileSuggestion {
  /** Stable within one board state, so React can key a list of these. */
  key: string;
  text: string;
  when: string;
}

/**
 * Process tiles the person has already written, in the WOOP: the if-then
 * action with its cue as the when/where, and each further clause of that
 * action as a step of its own. Nothing is invented and nothing is translated —
 * these are their words, offered back as tiles they can edit.
 *
 * Suggestions already on the board are dropped, so the row empties as it is
 * used rather than repeating what is there.
 */
export function suggestProcessTiles(board: Board, woop: Woop): TileSuggestion[] {
  const cue = woop.plan.cue.trim();
  const taken = new Set(tilesIn(board, 'process').map((tile) => tile.text.trim()));

  return splitIntoSteps(woop.plan.action)
    .filter((text) => text.length <= TILE_TEXT_MAX_LENGTH && !taken.has(text))
    .map((text, index) => ({
      key: `plan-${index}-${text}`,
      text,
      // The cue carries the first step; a later step follows the one before
      // it. A cue too long to be a tile's when is left for them to shorten.
      when: index === 0 && cue.length <= TILE_WHEN_MAX_LENGTH ? cue : '',
    }));
}

/** 「先寫十分鐘，再存檔」 as two steps. Keeps whole clauses, never characters. */
function splitIntoSteps(action: string): string[] {
  return action
    .split(/[，,；;。]|\bthen\b|\band then\b/i)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/**
 * The latest footprints as marbles. Newest first, and the date is deliberately
 * not part of the shape: the 足跡 zone shows what was written, never which day
 * it was or how many days ago (CLAUDE.md, "Kind tracking").
 */
export interface Marble {
  id: string;
  note: string;
}

/** The slice of a 足跡 record this zone reads. Structural, so core stays free
 *  of a dependency on the store that is itself built on core. */
export interface RecordedDay {
  id: string;
  date: string;
  note: string;
}

export function latestMarbles(checkins: readonly RecordedDay[], limit: number): Marble[] {
  return [...checkins]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-Math.max(0, limit))
    .reverse()
    .map((checkin) => ({ id: checkin.id, note: checkin.note.trim() }));
}

/** Trims only: a tile over the limit is a problem to report, never text to
 *  quietly cut off. */
function normaliseTile(tile: BoardTile): BoardTile {
  return { ...tile, text: tile.text.trim(), when: tile.when.trim() };
}
