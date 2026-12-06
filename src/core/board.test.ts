import { describe, expect, it } from 'vitest';
import {
  addTile,
  canAddTile,
  emptyBoard,
  latestMarbles,
  moveTile,
  removeTile,
  setOutOfMyHands,
  suggestProcessTiles,
  tilesIn,
  updateTile,
  validateTile,
  WHY_MAX_TILES,
  TILE_TEXT_MAX_LENGTH,
  OUT_OF_MY_HANDS_MAX_LENGTH,
  type Board,
} from './board';
import type { Woop } from './woop';

let next = 0;
const id = () => `t${(next += 1)}`;

function withProcess(...texts: string[]): Board {
  return texts.reduce(
    (board, text) => addTile(board, id(), { zone: 'process', text }),
    emptyBoard('user-a', 'm1'),
  );
}

const woop: Woop = {
  wish: '每天早上寫作',
  outcome: '寫完的那天早上，茶還是熱的',
  obstacle: '一坐下就想先看訊息',
  plan: { cue: '早上七點坐到桌前', action: '先寫十分鐘，再存檔' },
};

describe('board tiles', () => {
  it('starts empty, with nothing out of my hands yet', () => {
    expect(emptyBoard('user-a', 'm1')).toEqual({
      userId: 'user-a',
      manifestationId: 'm1',
      tiles: [],
      outOfMyHands: '',
    });
  });

  it('adds a process tile with its when and where', () => {
    const board = addTile(emptyBoard('user-a', 'm1'), 't1', {
      zone: 'process',
      text: '  寫十分鐘  ',
      when: '  早上坐到桌前 ',
      colour: 'honey',
    });
    expect(tilesIn(board, 'process')).toEqual([
      { id: 't1', zone: 'process', text: '寫十分鐘', when: '早上坐到桌前', colour: 'honey' },
    ]);
  });

  it('gives a tile the terracotta of the board by default', () => {
    const board = withProcess('寫十分鐘');
    expect(tilesIn(board, 'process')[0]?.colour).toBe('terracotta');
  });

  it('keeps no when on a sensory tile', () => {
    const board = addTile(emptyBoard('user-a', 'm1'), 't1', {
      zone: 'why',
      text: '茶還是熱的',
      when: '早上七點',
    });
    expect(tilesIn(board, 'why')[0]?.when).toBe('');
  });

  it('holds at most three sensory tiles, and says so before the fourth', () => {
    let board = emptyBoard('user-a', 'm1');
    for (let i = 0; i < WHY_MAX_TILES; i += 1) {
      expect(canAddTile(board, 'why')).toBe(true);
      board = addTile(board, id(), { zone: 'why', text: `畫面 ${i}` });
    }
    expect(canAddTile(board, 'why')).toBe(false);
    expect(() => addTile(board, id(), { zone: 'why', text: '再一張' })).toThrow(RangeError);
  });

  it('never runs out of room for the steps', () => {
    const board = withProcess(...Array.from({ length: 12 }, (_, i) => `第 ${i} 步`));
    expect(canAddTile(board, 'process')).toBe(true);
    expect(tilesIn(board, 'process')).toHaveLength(12);
  });

  it('refuses an empty or over-long tile', () => {
    const board = emptyBoard('user-a', 'm1');
    expect(validateTile({ text: '   ', when: '' })).toEqual([{ field: 'text', reason: 'empty' }]);
    expect(validateTile({ text: 'x'.repeat(TILE_TEXT_MAX_LENGTH + 1), when: '' })).toEqual([
      { field: 'text', reason: 'tooLong' },
    ]);
    expect(() => addTile(board, 't1', { zone: 'process', text: ' ' })).toThrow(RangeError);
    expect(() =>
      addTile(board, 't1', { zone: 'process', text: 'x'.repeat(TILE_TEXT_MAX_LENGTH + 1) }),
    ).toThrow(RangeError);
  });

  it('edits text, cue and colour in place', () => {
    const before = withProcess('寫十分鐘');
    const board = updateTile(before, before.tiles[0]?.id as string, {
      text: '寫十五分鐘',
      when: '早上七點',
      colour: 'kraft',
    });
    expect(tilesIn(board, 'process')[0]).toMatchObject({
      text: '寫十五分鐘',
      when: '早上七點',
      colour: 'kraft',
    });
  });

  it('leaves other tiles alone when one is edited or removed', () => {
    const board = withProcess('一', '二', '三');
    const edited = updateTile(board, board.tiles[1]?.id as string, { text: '二之二' });
    expect(edited.tiles.map((tile) => tile.text)).toEqual(['一', '二之二', '三']);
    const fewer = removeTile(board, board.tiles[1]?.id as string);
    expect(fewer.tiles.map((tile) => tile.text)).toEqual(['一', '三']);
  });

  it('keeps one line for what is not in my hands', () => {
    const board = setOutOfMyHands(emptyBoard('user-a', 'm1'), 'x'.repeat(200));
    expect(board.outOfMyHands).toHaveLength(OUT_OF_MY_HANDS_MAX_LENGTH);
  });

  it('carries no date, day count or deadline anywhere', () => {
    const board = addTile(emptyBoard('user-a', 'm1'), 't1', {
      zone: 'process',
      text: '寫十分鐘',
      when: '早上坐到桌前',
    });
    const keys = Object.keys({ ...board, ...board.tiles[0] });
    expect(keys.filter((key) => /date|day|deadline|due|remaining|count/i.test(key))).toEqual([]);
  });
});

describe('moving a tile', () => {
  it('moves up and down one place', () => {
    const board = withProcess('一', '二', '三');
    const second = board.tiles[1]?.id as string;
    expect(moveTile(board, second, 'up').tiles.map((t) => t.text)).toEqual(['二', '一', '三']);
    expect(moveTile(board, second, 'down').tiles.map((t) => t.text)).toEqual(['一', '三', '二']);
  });

  it('comes back unchanged at either end, or for a tile that is not there', () => {
    const board = withProcess('一', '二');
    expect(moveTile(board, board.tiles[0]?.id as string, 'up')).toEqual(board);
    expect(moveTile(board, board.tiles[1]?.id as string, 'down')).toEqual(board);
    expect(moveTile(board, 'nobody', 'up')).toEqual(board);
  });

  it('stays inside its own zone', () => {
    let board = withProcess('一', '二');
    board = addTile(board, 'w1', { zone: 'why', text: '茶還是熱的' });
    board = addTile(board, 'w2', { zone: 'why', text: '桌上很乾淨' });
    const moved = moveTile(board, 'w1', 'down');
    expect(tilesIn(moved, 'why').map((t) => t.text)).toEqual(['桌上很乾淨', '茶還是熱的']);
    expect(tilesIn(moved, 'process').map((t) => t.text)).toEqual(['一', '二']);
    // The first sensory tile cannot be pushed up into the steps.
    expect(moveTile(board, 'w1', 'up')).toEqual(board);
  });
});

describe('suggestions from the WOOP', () => {
  it('offers the if-then action as steps, the cue carrying the first', () => {
    expect(suggestProcessTiles(emptyBoard('user-a', 'm1'), woop)).toEqual([
      { key: 'plan-0-先寫十分鐘', text: '先寫十分鐘', when: '早上七點坐到桌前' },
      { key: 'plan-1-再存檔', text: '再存檔', when: '' },
    ]);
  });

  it('drops what is already on the board', () => {
    const board = withProcess('先寫十分鐘');
    expect(suggestProcessTiles(board, woop).map((s) => s.text)).toEqual(['再存檔']);
  });

  it('has nothing to offer from an empty plan', () => {
    expect(
      suggestProcessTiles(emptyBoard('user-a', 'm1'), { ...woop, plan: { cue: '', action: '' } }),
    ).toEqual([]);
  });

  it('splits an English plan on its own punctuation', () => {
    const plan = {
      cue: 'I sit at the desk at seven',
      action: 'Write for ten minutes, then save it',
    };
    expect(
      suggestProcessTiles(emptyBoard('user-a', 'm1'), { ...woop, plan }).map((s) => s.text),
    ).toEqual(['Write for ten minutes', 'save it']);
  });
});

describe('footprint marbles', () => {
  const day = (id: string, date: string, note = '') => ({ id, date, note });

  it('gives the latest first, with their notes and no dates', () => {
    const marbles = latestMarbles(
      [
        day('c1', '2026-12-01', '走了十分鐘'),
        day('c3', '2026-12-03', ' 寫了一頁 '),
        day('c2', '2026-12-02'),
      ],
      2,
    );
    expect(marbles).toEqual([
      { id: 'c3', note: '寫了一頁' },
      { id: 'c2', note: '' },
    ]);
  });

  it('is empty when nothing has been written down', () => {
    expect(latestMarbles([], 6)).toEqual([]);
  });
});
