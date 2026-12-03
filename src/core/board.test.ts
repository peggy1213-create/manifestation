import { describe, expect, it } from 'vitest';
import {
  BOARD_COLOURS,
  MAX_WHY_TILES,
  TILE_TEXT_MAX_LENGTH,
  canAddTile,
  isBoardColour,
  isBoardZone,
  isCompleteBoard,
  tilesIn,
  validateBoard,
  whyTilesLeft,
  type BoardItem,
  type BoardZone,
} from './board';

function tile(id: string, zone: BoardZone, text = '走到巷口'): BoardItem {
  return {
    id,
    zone,
    text,
    colour: 'terracotta',
    whenWhere: zone === 'process' ? '下班回到家' : '',
    position: { x: 0.2, y: 0.4 },
  };
}

const board: BoardItem[] = [tile('w1', 'why', '陪小孩玩'), tile('p1', 'process')];

describe('validateBoard', () => {
  it('is happy with one reason and one 小行動', () => {
    expect(validateBoard(board)).toEqual([]);
    expect(isCompleteBoard(board)).toBe(true);
  });

  it('allows three why tiles and no more', () => {
    const three = [tile('w1', 'why'), tile('w2', 'why'), tile('w3', 'why'), tile('p1', 'process')];
    expect(validateBoard(three)).toEqual([]);
    expect(validateBoard([...three, tile('w4', 'why')])).toEqual([
      { reason: 'tooManyWhy', limit: MAX_WHY_TILES },
    ]);
  });

  it('wants at least one process tile, however many reasons there are', () => {
    expect(validateBoard([tile('w1', 'why')])).toEqual([{ reason: 'noProcess', needed: 1 }]);
    expect(validateBoard([])).toEqual([{ reason: 'noProcess', needed: 1 }]);
  });

  it('reports both rules at once', () => {
    const whyOnly = Array.from({ length: 4 }, (_, i) => tile(`w${i}`, 'why'));
    expect(validateBoard(whyOnly)).toEqual([
      { reason: 'tooManyWhy', limit: MAX_WHY_TILES },
      { reason: 'noProcess', needed: 1 },
    ]);
  });

  it('names an empty or overlong tile', () => {
    expect(validateBoard([...board, tile('p2', 'process', '  ')])).toEqual([
      { reason: 'tileEmpty', id: 'p2' },
    ]);
    expect(
      validateBoard([...board, tile('p2', 'process', '走'.repeat(TILE_TEXT_MAX_LENGTH + 1))]),
    ).toEqual([{ reason: 'tileTooLong', id: 'p2', limit: TILE_TEXT_MAX_LENGTH }]);
  });
});

describe('canAddTile and whyTilesLeft', () => {
  it('caps why tiles and leaves process tiles open', () => {
    const three = Array.from({ length: MAX_WHY_TILES }, (_, i) => tile(`w${i}`, 'why'));
    expect(canAddTile(three, 'why')).toBe(false);
    expect(canAddTile(three, 'process')).toBe(true);
    expect(whyTilesLeft(three)).toBe(0);
    expect(whyTilesLeft([])).toBe(MAX_WHY_TILES);
  });
});

describe('tilesIn', () => {
  it('splits the zones', () => {
    expect(tilesIn(board, 'why').map((t) => t.id)).toEqual(['w1']);
    expect(tilesIn(board, 'process').map((t) => t.id)).toEqual(['p1']);
  });
});

describe('isBoardColour and isBoardZone', () => {
  it('only accepts palette colours and known zones', () => {
    for (const colour of BOARD_COLOURS) expect(isBoardColour(colour)).toBe(true);
    expect(isBoardColour('hotpink')).toBe(false);
    expect(isBoardZone('why')).toBe(true);
    expect(isBoardZone('outcome')).toBe(false);
  });
});
