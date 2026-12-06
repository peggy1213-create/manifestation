/**
 * 過程步驟 — the repeatable steps. These get most of the room on the 顯化板
 * and in rehearsal, because the process is the part a person can actually do
 * again tomorrow (CLAUDE.md: process over outcome).
 *
 * A step carries 什麼時候 and 在哪裡 as well as the action: an
 * implementation intention that names a time and a place is the form that
 * holds up, and "someday, somewhere" is the form that does not.
 */

/** One row as the builder holds it, mid-typing and all. */
export interface StepDraft {
  /** 小行動 — the action itself, one per line in the builder. */
  what: string;
  /** 什麼時候 */
  when: string;
  /** 在哪裡 */
  where: string;
}

/** A step once it is written down: trimmed, with an action, numbered. */
export interface ProcessStep {
  /** 1-based, in the order they were written. */
  index: number;
  what: string;
  when: string;
  where: string;
}

export const MAX_STEPS = 7;
export const STEP_MAX_LENGTH = 120;

export const emptyStep: StepDraft = { what: '', when: '', where: '' };

/**
 * The steps worth showing: rows with an action, trimmed and numbered. Rows
 * left blank are dropped rather than complained about — a blank line in the
 * middle of typing is not a mistake.
 */
export function parseSteps(drafts: readonly StepDraft[]): ProcessStep[] {
  return drafts
    .map((draft) => ({
      what: draft.what.trim(),
      when: draft.when.trim(),
      where: draft.where.trim(),
    }))
    .filter((step) => step.what.length > 0)
    .map((step, position) => ({ index: position + 1, ...step }));
}

/** The actions as one block of text, one per line, for the textarea. */
export function stepsToText(drafts: readonly StepDraft[]): string {
  return drafts.map((draft) => draft.what).join('\n');
}

/**
 * The textarea back into rows. 什麼時候 and 在哪裡 stay with the line they
 * were typed against, by position, so editing line 1 does not move line 3's
 * time and place somewhere else. Capped at MAX_STEPS: a list longer than that
 * is a plan nobody runs.
 */
export function stepsFromText(text: string, existing: readonly StepDraft[] = []): StepDraft[] {
  return text
    .split('\n')
    .slice(0, MAX_STEPS)
    .map((line, position) => ({
      what: line.slice(0, STEP_MAX_LENGTH),
      when: existing[position]?.when ?? '',
      where: existing[position]?.where ?? '',
    }));
}

/** True once there is at least one step with an action. */
export function hasAnyStep(drafts: readonly StepDraft[]): boolean {
  return parseSteps(drafts).length > 0;
}
