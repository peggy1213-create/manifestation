import { hasMarbleOn, marbleId } from '@/core/marbles';
import type { IsoDate } from '@/core/date';
import type { ClearPathStore, Marble } from './types';

export interface MarbleDrop {
  /** True the first time it is earned that day, false when the day already had one. */
  added: boolean;
  /** Every marble in the jar afterwards, so the jar can be drawn. */
  marbles: Marble[];
}

/**
 * Drops the amber marble a finished rehearsal earns.
 *
 * `date` is the viewer's own calendar day (src/core/today.ts), never a UTC one.
 * Rehearsing twice in a day leaves the jar as it was: the marble's id is
 * derived from the day, so the write is idempotent even if two tabs finish at
 * once.
 */
export async function dropRehearsalMarble(
  store: ClearPathStore,
  { userId, manifestationId, date }: { userId: string; manifestationId: string; date: IsoDate },
): Promise<MarbleDrop> {
  const before = await store.listMarbles(userId, manifestationId);
  const already = hasMarbleOn(before, date, 'rehearsal');

  const marble: Marble = {
    id: marbleId({ manifestationId, date, kind: 'rehearsal' }),
    userId,
    manifestationId,
    date,
    kind: 'rehearsal',
  };
  await store.recordMarble(marble);

  return { added: !already, marbles: await store.listMarbles(userId, manifestationId) };
}
