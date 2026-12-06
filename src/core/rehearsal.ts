import { boardOrWoop, processTiles, whyTiles, type Board, type BoardTile } from './board';
import type { IfThenPlan, Woop } from './woop';

/**
 * The three-minute rehearsal: settle, why, obstacle, process, plan.
 *
 * The order is the evidence-based part. Picturing the outcome on its own makes
 * people less likely to act, so the outcome is never rehearsed alone: it is
 * followed by the obstacle and then by the if-then plan (mental contrasting
 * plus implementation intentions). Most of the three minutes goes to the
 * process — the steps they can repeat — not to the finish.
 *
 * Pure timing and content logic, no React and no clock of its own: the caller
 * feeds it elapsed seconds, which is what makes it testable.
 */
export type RehearsalStepId = 'settle' | 'why' | 'obstacle' | 'process' | 'plan';

export interface RehearsalStep {
  id: RehearsalStepId;
  seconds: number;
}

export const REHEARSAL_STEPS: readonly RehearsalStep[] = [
  { id: 'settle', seconds: 20 },
  { id: 'why', seconds: 20 },
  { id: 'obstacle', seconds: 40 },
  { id: 'process', seconds: 80 },
  { id: 'plan', seconds: 20 },
];

export const REHEARSAL_SECONDS = REHEARSAL_STEPS.reduce((total, step) => total + step.seconds, 0);

/** 吸氣 4 秒, 吐氣 6 秒 — a longer out-breath, twice in the 20 seconds. */
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
const BREATH_CYCLE_SECONDS = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;

export interface RehearsalState {
  /** Index into REHEARSAL_STEPS; REHEARSAL_STEPS.length once it is over. */
  index: number;
  /** Seconds spent in the current step. */
  elapsed: number;
  paused: boolean;
}

export const rehearsalStart: RehearsalState = { index: 0, elapsed: 0, paused: false };

export function isFinished(state: RehearsalState): boolean {
  return state.index >= REHEARSAL_STEPS.length;
}

export function stepOf(state: RehearsalState): RehearsalStep | null {
  return REHEARSAL_STEPS[state.index] ?? null;
}

/** Whole seconds still to run in this step, rounded up, as a countdown reads. */
export function remainingInStep(state: RehearsalState): number {
  const step = stepOf(state);
  if (!step) return 0;
  return Math.max(0, Math.ceil(step.seconds - state.elapsed));
}

/** Seconds since the rehearsal began, so a progress bar can span the whole three minutes. */
export function elapsedTotal(state: RehearsalState): number {
  const before = REHEARSAL_STEPS.slice(0, state.index).reduce((total, s) => total + s.seconds, 0);
  return Math.min(REHEARSAL_SECONDS, before + state.elapsed);
}

/**
 * Moves the clock on. Leftover seconds carry into the next step, so a browser
 * that stopped sending frames for ten seconds lands where it should rather
 * than holding a step open.
 */
export function advance(state: RehearsalState, deltaSeconds: number): RehearsalState {
  if (state.paused || deltaSeconds <= 0 || isFinished(state)) return state;

  let { index, elapsed } = state;
  let left = deltaSeconds;

  while (left > 0) {
    const step = REHEARSAL_STEPS[index];
    if (!step) break;
    const room = step.seconds - elapsed;
    if (left < room) {
      elapsed += left;
      left = 0;
    } else {
      left -= room;
      index += 1;
      elapsed = 0;
    }
  }

  return { ...state, index, elapsed };
}

export function nextStep(state: RehearsalState): RehearsalState {
  return { ...state, index: Math.min(REHEARSAL_STEPS.length, state.index + 1), elapsed: 0 };
}

/** Back a step. From the finish screen that means the last step, not nowhere. */
export function previousStep(state: RehearsalState): RehearsalState {
  const from = Math.min(state.index, REHEARSAL_STEPS.length - 1);
  return { ...state, index: Math.max(0, from - 1), elapsed: 0 };
}

export function setPaused(state: RehearsalState, paused: boolean): RehearsalState {
  return { ...state, paused };
}

export function finishNow(state: RehearsalState): RehearsalState {
  return { ...state, index: REHEARSAL_STEPS.length, elapsed: 0 };
}

export type BreathPhase = 'in' | 'out';

export interface Breath {
  phase: BreathPhase;
  /** 0 at the start of the phase, 1 at its end — the ring's scale, and nothing else. */
  progress: number;
}

export function breathAt(secondsIntoStep: number): Breath {
  const into =
    ((secondsIntoStep % BREATH_CYCLE_SECONDS) + BREATH_CYCLE_SECONDS) % BREATH_CYCLE_SECONDS;
  if (into < BREATH_IN_SECONDS) {
    return { phase: 'in', progress: into / BREATH_IN_SECONDS };
  }
  return { phase: 'out', progress: (into - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS };
}

/**
 * Which process tile the 演練過程 step is on: the 80 seconds are shared evenly,
 * one tile at a time.
 */
export function processTileAt(secondsIntoStep: number, tileCount: number): number {
  if (tileCount <= 1) return 0;
  const step = REHEARSAL_STEPS.find((s) => s.id === 'process');
  const share = (step?.seconds ?? 0) / tileCount;
  if (share <= 0) return 0;
  return Math.min(tileCount - 1, Math.max(0, Math.floor(secondsIntoStep / share)));
}

/** What the rehearsal reads out, all of it in the person's own words. */
export interface RehearsalContent {
  why: BoardTile[];
  obstacle: string;
  process: BoardTile[];
  plan: IfThenPlan;
}

export function rehearsalContent(woop: Woop, board?: Board): RehearsalContent {
  const filled = boardOrWoop(woop, board);
  return {
    why: whyTiles(filled),
    obstacle: woop.obstacle,
    process: processTiles(filled),
    plan: woop.plan,
  };
}
