import type { IsoDate } from './date';
import type { MarbleKind } from './jar';

/**
 * The one person using this browser. There is no sign-in and no server, but
 * every store function is still scoped by a userId, so the contract does not
 * change when this moves behind a Worker and D1 (CLAUDE.md, "Conventions").
 */
export const LOCAL_USER = 'local';

/** A new id for a 顯化. Random, never derived from anything someone wrote. */
export function newId(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  } catch {
    // Older WebViews, and any browser refusing crypto in a non-secure context.
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * A marble's id is its place in the jar: one 顯化, one day, one kind. Being
 * derived rather than random is what makes dropping a marble idempotent — the
 * same tap twice cannot leave two marbles behind.
 */
export function marbleId(manifestationId: string, date: IsoDate, kind: MarbleKind): string {
  return `${manifestationId}:${date}:${kind}`;
}
