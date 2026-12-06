import { describe, expect, it } from 'vitest';
import {
  BREATH_IN_SECONDS,
  REHEARSAL_SECONDS,
  REHEARSAL_STEPS,
  advance,
  breathAt,
  elapsedTotal,
  finishNow,
  isFinished,
  nextStep,
  previousStep,
  processTileAt,
  rehearsalContent,
  rehearsalStart,
  remainingInStep,
  setPaused,
  stepOf,
  type RehearsalState,
} from './rehearsal';
import type { Board } from './board';
import type { Woop } from './woop';

const woop: Woop = {
  wish: '每週跑三次',
  outcome: '睡得比較好，早上有精神',
  obstacle: '下班太累，一坐下就不想動',
  plan: { cue: '下班回到家', action: '換上跑鞋' },
};

describe('the five steps', () => {
  it('runs for three minutes', () => {
    expect(REHEARSAL_SECONDS).toBe(180);
  });

  it('is settle, why, obstacle, process, plan', () => {
    expect(REHEARSAL_STEPS.map((step) => step.id)).toEqual([
      'settle',
      'why',
      'obstacle',
      'process',
      'plan',
    ]);
  });

  it('gives the process more time than the outcome it is for', () => {
    const seconds = (id: string) => REHEARSAL_STEPS.find((step) => step.id === id)?.seconds ?? 0;
    expect(seconds('process')).toBeGreaterThan(seconds('why'));
    expect(seconds('process')).toBeGreaterThan(seconds('obstacle'));
  });

  it('never pictures the outcome without the obstacle and the plan after it', () => {
    const ids = REHEARSAL_STEPS.map((step) => step.id);
    expect(ids.indexOf('obstacle')).toBeGreaterThan(ids.indexOf('why'));
    expect(ids.indexOf('plan')).toBeGreaterThan(ids.indexOf('obstacle'));
  });
});

describe('advance', () => {
  it('counts seconds inside a step', () => {
    const state = advance(rehearsalStart, 5);
    expect(state).toMatchObject({ index: 0, elapsed: 5 });
    expect(remainingInStep(state)).toBe(15);
  });

  it('moves to the next step when a step runs out', () => {
    const state = advance(rehearsalStart, 20);
    expect(stepOf(state)?.id).toBe('why');
    expect(state.elapsed).toBe(0);
  });

  it('carries leftover seconds forward, so a sleeping tab lands in the right place', () => {
    const state = advance(rehearsalStart, 45);
    expect(stepOf(state)?.id).toBe('obstacle');
    expect(state.elapsed).toBe(5);
  });

  it('ends after the whole three minutes and goes no further', () => {
    const state = advance(rehearsalStart, REHEARSAL_SECONDS);
    expect(isFinished(state)).toBe(true);
    expect(advance(state, 30)).toEqual(state);
    expect(remainingInStep(state)).toBe(0);
  });

  it('stands still while paused', () => {
    const paused = setPaused(advance(rehearsalStart, 3), true);
    expect(advance(paused, 10)).toEqual(paused);
    expect(advance(setPaused(paused, false), 2).elapsed).toBe(5);
  });

  it('reports the seconds since the start, for the whole-session progress', () => {
    expect(elapsedTotal(rehearsalStart)).toBe(0);
    expect(elapsedTotal(advance(rehearsalStart, 25))).toBe(25);
    expect(elapsedTotal(advance(rehearsalStart, 999))).toBe(REHEARSAL_SECONDS);
  });
});

describe('next and back', () => {
  it('starts the step it moves to from the top', () => {
    const state = nextStep(advance(rehearsalStart, 12));
    expect(state).toMatchObject({ index: 1, elapsed: 0 });
  });

  it('goes back a step', () => {
    const third: RehearsalState = { index: 2, elapsed: 30, paused: false };
    expect(previousStep(third)).toMatchObject({ index: 1, elapsed: 0 });
  });

  it('stays on the first step when there is nothing behind it', () => {
    expect(previousStep(rehearsalStart).index).toBe(0);
  });

  it('comes back from the end onto the last step', () => {
    const state = previousStep(finishNow(rehearsalStart));
    expect(stepOf(state)?.id).toBe('process');
  });

  it('finishes from the last step', () => {
    const last: RehearsalState = { index: REHEARSAL_STEPS.length - 1, elapsed: 0, paused: false };
    expect(isFinished(nextStep(last))).toBe(true);
  });

  it('keeps a pause across a move, so a pause is not a way to be rushed', () => {
    const paused = setPaused(rehearsalStart, true);
    expect(nextStep(paused).paused).toBe(true);
    expect(previousStep(nextStep(paused)).paused).toBe(true);
  });
});

describe('breathing', () => {
  it('breathes in first', () => {
    expect(breathAt(0)).toEqual({ phase: 'in', progress: 0 });
    expect(breathAt(2).phase).toBe('in');
  });

  it('breathes out for longer than it breathes in', () => {
    expect(breathAt(BREATH_IN_SECONDS).phase).toBe('out');
    expect(breathAt(9).phase).toBe('out');
  });

  it('repeats, so the twenty seconds hold two whole breaths', () => {
    expect(breathAt(10)).toEqual(breathAt(0));
    expect(breathAt(19.5)).toEqual(breathAt(9.5));
  });

  it('grows from nothing to full across a phase', () => {
    expect(breathAt(2).progress).toBeCloseTo(0.5);
    expect(breathAt(7).progress).toBeCloseTo(0.5);
  });
});

describe('stepping through the process tiles', () => {
  it('shares the eighty seconds evenly', () => {
    expect(processTileAt(0, 4)).toBe(0);
    expect(processTileAt(19, 4)).toBe(0);
    expect(processTileAt(20, 4)).toBe(1);
    expect(processTileAt(79, 4)).toBe(3);
  });

  it('stays on the only tile there is', () => {
    expect(processTileAt(0, 1)).toBe(0);
    expect(processTileAt(79, 1)).toBe(0);
  });

  it('never runs past the last tile, however long the step is held open', () => {
    expect(processTileAt(500, 3)).toBe(2);
  });

  it('survives an empty board without an index to show', () => {
    expect(processTileAt(10, 0)).toBe(0);
  });
});

describe('what it reads out', () => {
  it('uses the words the person wrote', () => {
    const content = rehearsalContent(woop);
    expect(content.why.map((tile) => tile.text)).toEqual(['睡得比較好，早上有精神']);
    expect(content.obstacle).toBe('下班太累，一坐下就不想動');
    expect(content.process.map((tile) => tile.text)).toEqual(['換上跑鞋']);
    expect(content.plan).toEqual({ cue: '下班回到家', action: '換上跑鞋' });
  });

  it('prefers the board once there is one', () => {
    const board: Board = {
      tiles: [
        { id: 't1', kind: 'process', text: '放跑鞋在門口' },
        { id: 't2', kind: 'why', text: '想陪小孩跑' },
        { id: 't3', kind: 'process', text: '走路十分鐘再跑' },
        { id: 't4', kind: 'outcome', text: '跑完的那個早上' },
      ],
    };
    const content = rehearsalContent(woop, board);
    expect(content.why.map((tile) => tile.text)).toEqual(['想陪小孩跑']);
    expect(content.process.map((tile) => tile.text)).toEqual(['放跑鞋在門口', '走路十分鐘再跑']);
  });

  it('ignores a tile with nothing written on it', () => {
    const board: Board = { tiles: [{ id: 't1', kind: 'process', text: '   ' }] };
    expect(rehearsalContent(woop, board).process.map((tile) => tile.text)).toEqual(['換上跑鞋']);
  });
});
