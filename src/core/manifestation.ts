import type { IsoDate } from './date';
import { formatIfThen, type Woop } from './woop';

/**
 * One 顯化. WOOP (wish, outcome, obstacle, plan) with two additions the app
 * needs: `why`, the reason behind the 願望, and `steps`, the repeatable 小行動
 * that the board and the rehearsal give most of their space to.
 *
 * The outcome and the obstacle sit in the same record on purpose: the
 * evidence-based part of mental contrasting is the pairing, so nothing here
 * lets an outcome be stored without the obstacle and an if-then line.
 */
export interface ManifestationDraft {
  /** 願望 — what the person wants, in their own words. */
  wish: string;
  /** 為什麼 — why it matters to them. Optional: some people only have the 願望 at first. */
  why: string;
  /** 最好的結果 — the best realistic outcome, and how it would feel. */
  outcome: string;
  /** 內在阻礙 — the obstacle inside the person. */
  obstacle: string;
  /** 如果 — the cue: a situation, time or place. */
  ifCue: string;
  /** 就 — the small action taken when the cue happens. */
  thenAction: string;
  /** 小行動 — repeatable steps. A step marble points at one of these by index. */
  steps: string[];
  /** 1–5: how likely the person feels this 願望 is. Low means offer a smaller one. */
  likelihood: number;
  status: ManifestationStatus;
  /** Day 1 of the 66-day path. */
  startDate: IsoDate;
}

export interface Manifestation extends ManifestationDraft {
  id: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * `resting` is not a failure state and carries no guilt copy: a path can be
 * put down and picked up again (CLAUDE.md, "Kind tracking").
 */
export type ManifestationStatus = 'draft' | 'active' | 'resting' | 'done';

export const MANIFESTATION_STATUSES = ['draft', 'active', 'resting', 'done'] as const;

export const WISH_MAX_LENGTH = 120;
export const STEP_MAX_LENGTH = 120;
export const FIELD_MAX_LENGTH = 500;
export const MAX_STEPS = 5;
export const MIN_STEPS = 1;

export const LIKELIHOOD_MIN = 1;
export const LIKELIHOOD_MAX = 5;
/** Below this, the app offers a smaller 願望 rather than more encouragement. */
export const LIKELIHOOD_SMALLER_WISH_BELOW = 4;

export type ManifestationField =
  | 'wish'
  | 'why'
  | 'outcome'
  | 'obstacle'
  | 'ifCue'
  | 'thenAction'
  | 'steps'
  | 'likelihood';

export interface ManifestationProblem {
  field: ManifestationField;
  reason: 'empty' | 'tooLong' | 'tooMany' | 'outOfRange';
}

interface TextRule {
  field: ManifestationField;
  value: (draft: ManifestationDraft) => string;
  max: number;
  required: boolean;
}

const textRules: readonly TextRule[] = [
  { field: 'wish', value: (d) => d.wish, max: WISH_MAX_LENGTH, required: true },
  { field: 'why', value: (d) => d.why, max: FIELD_MAX_LENGTH, required: false },
  { field: 'outcome', value: (d) => d.outcome, max: FIELD_MAX_LENGTH, required: true },
  { field: 'obstacle', value: (d) => d.obstacle, max: FIELD_MAX_LENGTH, required: true },
  { field: 'ifCue', value: (d) => d.ifCue, max: FIELD_MAX_LENGTH, required: true },
  { field: 'thenAction', value: (d) => d.thenAction, max: FIELD_MAX_LENGTH, required: true },
];

/** Every problem with a draft at once, so a form can show them all together. */
export function validateManifestation(draft: ManifestationDraft): ManifestationProblem[] {
  const problems: ManifestationProblem[] = [];

  for (const rule of textRules) {
    const value = rule.value(draft).trim();
    if (value.length === 0) {
      if (rule.required) problems.push({ field: rule.field, reason: 'empty' });
      continue;
    }
    if (value.length > rule.max) problems.push({ field: rule.field, reason: 'tooLong' });
  }

  const steps = draft.steps.map((step) => step.trim()).filter((step) => step.length > 0);
  if (steps.length < MIN_STEPS) problems.push({ field: 'steps', reason: 'empty' });
  else if (steps.length > MAX_STEPS) problems.push({ field: 'steps', reason: 'tooMany' });
  else if (steps.some((step) => step.length > STEP_MAX_LENGTH)) {
    problems.push({ field: 'steps', reason: 'tooLong' });
  }

  if (
    !Number.isInteger(draft.likelihood) ||
    draft.likelihood < LIKELIHOOD_MIN ||
    draft.likelihood > LIKELIHOOD_MAX
  ) {
    problems.push({ field: 'likelihood', reason: 'outOfRange' });
  }

  return problems;
}

export function isCompleteManifestation(draft: ManifestationDraft): boolean {
  return validateManifestation(draft).length === 0;
}

/**
 * A 願望 the person barely believes in is a 願望 to make smaller, not one to
 * push harder on: mental contrasting only helps when the outcome feels
 * reachable (Oettingen). This is a suggestion the UI offers, never a block.
 */
export function suggestsSmallerWish(likelihood: number): boolean {
  return likelihood < LIKELIHOOD_SMALLER_WISH_BELOW;
}

/** Trims every field and drops blank steps, so nothing stored carries stray whitespace. */
export function normaliseManifestation(draft: ManifestationDraft): ManifestationDraft {
  return {
    ...draft,
    wish: draft.wish.trim(),
    why: draft.why.trim(),
    outcome: draft.outcome.trim(),
    obstacle: draft.obstacle.trim(),
    ifCue: draft.ifCue.trim(),
    thenAction: draft.thenAction.trim(),
    steps: draft.steps.map((step) => step.trim()).filter((step) => step.length > 0),
  };
}

/** The WOOP view of a 顯化, for the rehearsal script and the board. */
export function toWoop(draft: ManifestationDraft): Woop {
  return {
    wish: draft.wish,
    outcome: draft.outcome,
    obstacle: draft.obstacle,
    plan: { cue: draft.ifCue, action: draft.thenAction },
  };
}

/** 如果…，就…。 — the plan as one sentence. */
export function ifThenSentence(draft: ManifestationDraft): string {
  return formatIfThen({ cue: draft.ifCue, action: draft.thenAction });
}

export function hasIfThen(draft: ManifestationDraft): boolean {
  return draft.ifCue.trim().length > 0 && draft.thenAction.trim().length > 0;
}

export function stepAt(draft: ManifestationDraft, index: number): string | null {
  return draft.steps[index] ?? null;
}

export const emptyManifestationDraft: ManifestationDraft = {
  wish: '',
  why: '',
  outcome: '',
  obstacle: '',
  ifCue: '',
  thenAction: '',
  steps: [],
  likelihood: 3,
  status: 'draft',
  startDate: '',
};
