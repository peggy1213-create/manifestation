import type { IsoDate } from '@/core/date';
import { clampLikelihood } from '@/core/likelihood';
import { emptyStep, MAX_STEPS, type StepDraft } from '@/core/steps';
import { emptyWoop, isCompleteWoop, type Woop } from '@/core/woop';
import type { Manifestation, ManifestationStatus } from './types';

/** A fresh, empty 顯化, ready for the first question in the builder. */
export function blankManifestation({
  id,
  userId,
  startDate,
  now,
}: {
  id: string;
  userId: string;
  startDate: IsoDate;
  now: string;
}): Manifestation {
  return {
    id,
    userId,
    woop: emptyWoop,
    steps: [{ ...emptyStep }],
    likelihood: null,
    status: 'draft',
    startDate,
    createdAt: now,
    updatedAt: now,
    releasedAt: null,
  };
}

/**
 * `draft` until the WOOP is whole, then `walking`. 放下 is never undone by an
 * edit: a released 顯化 that someone goes back to fix stays released until they
 * pick it up again themselves.
 */
export function statusFor(record: Manifestation): ManifestationStatus {
  if (record.status === 'released') return 'released';
  return isCompleteWoop(record.woop) ? 'walking' : 'draft';
}

const statuses: readonly ManifestationStatus[] = ['draft', 'walking', 'released'];

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function woopFrom(value: unknown): Woop {
  const raw = (value ?? {}) as Record<string, unknown>;
  const plan = (raw.plan ?? {}) as Record<string, unknown>;
  return {
    wish: text(raw.wish),
    outcome: text(raw.outcome),
    obstacle: text(raw.obstacle),
    plan: { cue: text(plan.cue), action: text(plan.action) },
  };
}

function stepsFrom(value: unknown): StepDraft[] {
  if (!Array.isArray(value)) return [{ ...emptyStep }];
  const steps = value.slice(0, MAX_STEPS).map((entry): StepDraft => {
    const raw = (entry ?? {}) as Record<string, unknown>;
    return { what: text(raw.what), when: text(raw.when), where: text(raw.where) };
  });
  return steps.length > 0 ? steps : [{ ...emptyStep }];
}

/**
 * Whatever is in storage, read as a 顯化 we can render.
 *
 * Storage is a file on someone's own machine: it can hold a record written by
 * last month's build, or one they edited by hand. A missing field must give a
 * blank line in the builder, never a crash on the list page.
 */
export function normaliseManifestation(value: unknown): Manifestation | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== 'string' || typeof raw.userId !== 'string') return null;

  const createdAt = text(raw.createdAt);
  const likelihood = typeof raw.likelihood === 'number' ? clampLikelihood(raw.likelihood) : null;
  const releasedAt = typeof raw.releasedAt === 'string' ? raw.releasedAt : null;
  const stored = raw.status;
  const status = statuses.includes(stored as ManifestationStatus)
    ? (stored as ManifestationStatus)
    : releasedAt
      ? 'released'
      : 'draft';

  const record: Manifestation = {
    id: raw.id,
    userId: raw.userId,
    woop: woopFrom(raw.woop),
    steps: stepsFrom(raw.steps),
    likelihood,
    status,
    startDate: text(raw.startDate),
    createdAt,
    updatedAt: text(raw.updatedAt) || createdAt,
    releasedAt,
  };

  // A record written before `status` existed still has a whole WOOP or not.
  return { ...record, status: statusFor(record) };
}
