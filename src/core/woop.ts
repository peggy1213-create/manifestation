/**
 * WOOP: Wish, Outcome, Obstacle, Plan (Oettingen's mental contrasting plus
 * implementation intentions). Every outcome is followed by the obstacle and an
 * if-then plan — that pairing is the evidence-based part, so the model makes it
 * impossible to store an outcome without them.
 */
export interface Woop {
  /** 願望 — what the person wants, in their own words. */
  wish: string;
  /** 最好的結果 — the best realistic outcome, and how it would feel. */
  outcome: string;
  /** 內在阻礙 — the obstacle inside the person, not the world's fault. */
  obstacle: string;
  /** 如果…就… — the if-then plan that answers that obstacle. */
  plan: IfThenPlan;
}

export interface IfThenPlan {
  /** 如果 — the cue: a situation, time or place. */
  cue: string;
  /** 就 — the small action taken when the cue happens. */
  action: string;
}

export const WISH_MAX_LENGTH = 120;
export const FIELD_MAX_LENGTH = 500;

export type WoopField = 'wish' | 'outcome' | 'obstacle' | 'cue' | 'action';

export interface WoopProblem {
  field: WoopField;
  reason: 'empty' | 'tooLong';
}

const limits: Record<WoopField, number> = {
  wish: WISH_MAX_LENGTH,
  outcome: FIELD_MAX_LENGTH,
  obstacle: FIELD_MAX_LENGTH,
  cue: FIELD_MAX_LENGTH,
  action: FIELD_MAX_LENGTH,
};

/** Every problem with a draft, so the form can show them all at once. */
export function validateWoop(draft: Woop): WoopProblem[] {
  const values: Record<WoopField, string> = {
    wish: draft.wish,
    outcome: draft.outcome,
    obstacle: draft.obstacle,
    cue: draft.plan.cue,
    action: draft.plan.action,
  };

  return (Object.keys(values) as WoopField[]).flatMap((field): WoopProblem[] => {
    const value = values[field].trim();
    if (value.length === 0) return [{ field, reason: 'empty' }];
    if (value.length > limits[field]) return [{ field, reason: 'tooLong' }];
    return [];
  });
}

export function isCompleteWoop(draft: Woop): boolean {
  return validateWoop(draft).length === 0;
}

/** Trims every field, so stored copy never carries stray whitespace. */
export function normaliseWoop(draft: Woop): Woop {
  return {
    wish: draft.wish.trim(),
    outcome: draft.outcome.trim(),
    obstacle: draft.obstacle.trim(),
    plan: { cue: draft.plan.cue.trim(), action: draft.plan.action.trim() },
  };
}

/** Trailing sentence punctuation, so the sentence does not end "。。". */
const TRAILING_PUNCTUATION = /[。．.，,、;；:：!！?？\s]+$/u;

/**
 * The plan as one sentence, for the live preview in the builder, rehearsal and
 * the board. Written out in each locale rather than translated: 如果…就… is one
 * clause in zh-TW and "If…, then…" is two in English.
 */
export function formatIfThen(plan: IfThenPlan, locale: string = 'zh-TW'): string {
  const cue = plan.cue.trim().replace(TRAILING_PUNCTUATION, '');
  const action = plan.action.trim().replace(TRAILING_PUNCTUATION, '');
  if (locale.startsWith('en')) return `If ${cue}, then ${action}.`;
  return `如果${cue}，就${action}。`;
}

export const emptyWoop: Woop = {
  wish: '',
  outcome: '',
  obstacle: '',
  plan: { cue: '', action: '' },
};
