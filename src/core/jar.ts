import { hasMarbleOn, type Marble, type MarbleKind } from './marble';
import type { IsoDate } from './date';

/**
 * A jar holds 30 marbles. When it is full the app asks for a label — what this
 * stretch of the path was about — and the jar moves to the shelf, where it
 * stays as something finished rather than something to beat.
 */
export const JAR_CAPACITY = 30;

export interface Jar {
  id: string;
  /** What the person called this jar. Null until it is sealed. */
  label: string | null;
  marbles: Marble[];
  /** ISO timestamp. Null while the jar is still being filled. */
  sealedAt: string | null;
}

export function newJar(id: string): Jar {
  return { id, label: null, marbles: [], sealedAt: null };
}

export function isFull(jar: Jar): boolean {
  return jar.marbles.length >= JAR_CAPACITY;
}

export function isSealed(jar: Jar): boolean {
  return jar.sealedAt !== null;
}

/** Full, but not yet named: the one moment the app asks for a label. */
export function needsLabel(jar: Jar): boolean {
  return isFull(jar) && !isSealed(jar);
}

/** Every marble across every jar, oldest jar first. */
export function allMarbles(jars: readonly Jar[]): Marble[] {
  return jars.flatMap((jar) => jar.marbles);
}

/** The jar being filled: the first unsealed jar with room left. */
export function openJar(jars: readonly Jar[]): Jar | null {
  return jars.find((jar) => !isSealed(jar) && !isFull(jar)) ?? null;
}

/** Sealed jars, in the order they were sealed. */
export function shelf(jars: readonly Jar[]): Jar[] {
  return jars.filter(isSealed).sort((a, b) => (a.sealedAt ?? '').localeCompare(b.sealedAt ?? ''));
}

export type PlaceResult =
  | { status: 'added'; jars: Jar[]; jarId: string }
  | { status: 'duplicate'; date: IsoDate; kind: MarbleKind };

/**
 * Drops a marble into the open jar, opening a new one when there is no room.
 * Refuses a second marble of the same kind on the same day.
 */
export function placeMarble(jars: readonly Jar[], marble: Marble, newJarId: string): PlaceResult {
  if (hasMarbleOn(allMarbles(jars), marble.date, marble.kind)) {
    return { status: 'duplicate', date: marble.date, kind: marble.kind };
  }

  const open = openJar(jars);
  if (!open) {
    const fresh: Jar = { ...newJar(newJarId), marbles: [marble] };
    return { status: 'added', jars: [...jars, fresh], jarId: fresh.id };
  }

  return {
    status: 'added',
    jars: jars.map((jar) =>
      jar.id === open.id ? { ...jar, marbles: [...jar.marbles, marble] } : jar,
    ),
    jarId: open.id,
  };
}

export type SealResult =
  | { status: 'sealed'; jars: Jar[] }
  | { status: 'missing' }
  | { status: 'alreadySealed' }
  | { status: 'labelEmpty' }
  | { status: 'empty' };

/**
 * Names a jar and puts it on the shelf. A full jar is the usual moment, but a
 * jar can also be sealed early — a 顯化 that comes to rest at 12 marbles still
 * deserves its place on the shelf.
 */
export function sealJar(
  jars: readonly Jar[],
  jarId: string,
  label: string,
  sealedAt: string,
): SealResult {
  const jar = jars.find((candidate) => candidate.id === jarId);
  if (!jar) return { status: 'missing' };
  if (isSealed(jar)) return { status: 'alreadySealed' };
  if (jar.marbles.length === 0) return { status: 'empty' };

  const trimmed = label.trim();
  if (trimmed.length === 0) return { status: 'labelEmpty' };

  return {
    status: 'sealed',
    jars: jars.map((candidate) =>
      candidate.id === jarId ? { ...candidate, label: trimmed, sealedAt } : candidate,
    ),
  };
}

export const JAR_LABEL_MAX_LENGTH = 40;
