import { placeMarble, type Jar } from '@/core/jar';
import { makeMarble } from '@/core/marble';
import { isIsoDate } from '@/core/date';
import { SCHEMA_VERSION, emptyDocument, type ClearPathDocument } from './schema';
import { parseDocument } from './validate';
import { newId } from './ids';

/**
 * Document migrations. Each entry takes the shape version `n` wrote and
 * returns version `n + 1`; `migrateDocument` walks the chain, so a document
 * written months ago opens without the person losing anything.
 *
 * Nothing here throws: a document that cannot be understood is reported as
 * unreadable and the stored copy is left where it is, never overwritten.
 */
type Row = Record<string, unknown>;

type Migration = (document: Row) => Row;

/**
 * 0 → 1: the first dev build stored `{ manifestations: [{ woop: {...} }],
 * checkins: [...] }` under a different key, with a userId on every row from
 * the days when a Worker and D1 were expected first. Flatten the WOOP, turn
 * each 記下今天 into a step marble in a jar, and drop the userId.
 */
const legacyToV1: Migration = (document) => {
  const next = emptyDocument();
  const jarsByManifestation = new Map<string, Jar[]>();

  for (const row of rows(document['manifestations'])) {
    const id = text(row['id']) || newId();
    const woop = isRow(row['woop']) ? row['woop'] : {};
    const plan = isRow(woop['plan']) ? woop['plan'] : {};
    const createdAt = text(row['createdAt']) || new Date(0).toISOString();
    const startDate = text(row['startDate']);
    if (!isIsoDate(startDate)) continue;

    next.manifestations.push({
      id,
      wish: text(woop['wish']),
      why: '',
      outcome: text(woop['outcome']),
      obstacle: text(woop['obstacle']),
      ifCue: text(plan['cue']),
      thenAction: text(plan['action']),
      // The old shape had no 小行動; the if-then action is the one step we know of.
      steps: text(plan['action']) ? [text(plan['action'])] : [],
      likelihood: 3,
      status: 'active',
      startDate,
      createdAt,
      updatedAt: createdAt,
    });
    jarsByManifestation.set(id, []);
  }

  // 記下今天 became a step marble. Oldest day first, so marbles land in the
  // jars in the order they were lived.
  const checkins = rows(document['checkins'])
    .map((row) => ({
      manifestationId: text(row['manifestationId']),
      date: text(row['date']),
      note: text(row['note']),
    }))
    .filter((checkin) => isIsoDate(checkin.date))
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const checkin of checkins) {
    const jars = jarsByManifestation.get(checkin.manifestationId);
    if (!jars) continue;
    const marble = makeMarble(newId(), {
      date: checkin.date,
      kind: 'step',
      note: checkin.note,
    });
    const result = placeMarble(jars, marble, newId());
    // A duplicate day simply does not get a second marble.
    if (result.status === 'added') jarsByManifestation.set(checkin.manifestationId, result.jars);
  }

  for (const [manifestationId, jars] of jarsByManifestation) {
    for (const jar of jars) next.jars.push({ ...jar, manifestationId });
  }

  next.version = 1;
  return next as unknown as Row;
};

export const migrations: Readonly<Record<number, Migration>> = { 0: legacyToV1 };

export type MigrationResult =
  | { status: 'ok'; document: ClearPathDocument; from: number; problems: string[] }
  | { status: 'tooNew'; version: number }
  | { status: 'unreadable'; problems: string[] };

/** The version a stored document claims. Anything unversioned is the first build. */
export function documentVersion(value: unknown): number {
  if (!isRow(value)) return 0;
  const version = value['version'];
  return typeof version === 'number' && Number.isFinite(version) ? Math.floor(version) : 0;
}

/** Walks a stored document up to the current schema version. */
export function migrateDocument(value: unknown): MigrationResult {
  if (!isRow(value)) return { status: 'unreadable', problems: ['not an object'] };

  const from = documentVersion(value);
  if (from > SCHEMA_VERSION) return { status: 'tooNew', version: from };

  let current: Row = value;
  for (let version = from; version < SCHEMA_VERSION; version += 1) {
    const migration = migrations[version];
    if (!migration) {
      return { status: 'unreadable', problems: [`no migration from version ${version}`] };
    }
    try {
      current = migration(current);
    } catch (error) {
      return {
        status: 'unreadable',
        problems: [`migration from version ${version} failed: ${String(error)}`],
      };
    }
  }

  const parsed = parseDocument(current);
  if (!parsed.ok) return { status: 'unreadable', problems: parsed.problems };
  return { status: 'ok', document: parsed.document, from, problems: parsed.problems };
}

function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter(isRow) : [];
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
