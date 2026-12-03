import { allMarbles, isSealed } from '@/core/jar';
import type { IsoDate } from '@/core/date';
import { StorageError } from './errors';
import { migrateDocument } from './migrations';
import { SCHEMA_VERSION, type ClearPathDocument } from './schema';

/**
 * 備份檔. The app has no server, so the only way out of a browser is a file
 * the person keeps. The envelope names the app and the schema version, so an
 * import can tell our file from any other JSON and migrate an older one.
 */
export const BACKUP_APP = 'clearpath';

export interface Backup {
  app: typeof BACKUP_APP;
  schemaVersion: number;
  exportedAt: string;
  document: ClearPathDocument;
}

/** What the person is shown before anything is replaced. */
export interface BackupPreview {
  manifestations: number;
  wishes: string[];
  marbles: number;
  jars: number;
  sealedJars: number;
  boardItems: number;
  cardDraws: number;
  firstDate: IsoDate | null;
  lastDate: IsoDate | null;
  exportedAt: string | null;
  schemaVersion: number;
  /** Anything the file carried that this build had to leave out. */
  notes: string[];
}

export function exportBackup(document: ClearPathDocument, exportedAt: string): string {
  const backup: Backup = {
    app: BACKUP_APP,
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    document,
  };
  // Pretty-printed: a backup a person can open and read is a backup they trust.
  return `${JSON.stringify(backup, null, 2)}\n`;
}

/** 顯化備份-2026-12-03.json */
export function backupFileName(today: IsoDate): string {
  return `顯化備份-${today}.json`;
}

export type ImportResult =
  | { ok: true; document: ClearPathDocument; preview: BackupPreview }
  | { ok: false; error: StorageError; problems: string[] };

/**
 * Reads a backup file and describes it, without changing anything. The caller
 * shows the preview, and only then calls `store.replaceAll(result.document)`.
 */
export function readBackup(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: new StorageError('invalidBackup'), problems: ['not JSON'] };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: new StorageError('invalidBackup'), problems: ['not an object'] };
  }

  const envelope = parsed as Partial<Backup> & Record<string, unknown>;
  // Accept both the envelope and a bare document, which is what a person gets
  // if they copy the inner object out of the file by hand.
  const looksLikeOurs =
    envelope.app === BACKUP_APP ||
    (typeof envelope['version'] === 'number' && Array.isArray(envelope['manifestations']));
  if (!looksLikeOurs) {
    return {
      ok: false,
      error: new StorageError('invalidBackup'),
      problems: ['no clearpath backup inside'],
    };
  }

  const body = envelope.app === BACKUP_APP ? envelope.document : parsed;
  const migrated = migrateDocument(body);
  if (migrated.status === 'tooNew') {
    return {
      ok: false,
      error: new StorageError('tooNew'),
      problems: [`written by a newer version (${migrated.version})`],
    };
  }
  if (migrated.status === 'unreadable') {
    return { ok: false, error: new StorageError('invalidBackup'), problems: migrated.problems };
  }

  const exportedAt = typeof envelope.exportedAt === 'string' ? envelope.exportedAt : null;
  return {
    ok: true,
    document: migrated.document,
    preview: describeBackup(migrated.document, exportedAt, migrated.problems),
  };
}

export function describeBackup(
  document: ClearPathDocument,
  exportedAt: string | null,
  notes: string[] = [],
): BackupPreview {
  const marbles = allMarbles(document.jars);
  const dates = marbles.map((marble) => marble.date).sort();

  return {
    manifestations: document.manifestations.length,
    wishes: document.manifestations.map((record) => record.wish).filter((wish) => wish.length > 0),
    marbles: marbles.length,
    jars: document.jars.length,
    sealedJars: document.jars.filter(isSealed).length,
    boardItems: document.board.length,
    cardDraws: document.draws.length,
    firstDate: dates[0] ?? null,
    lastDate: dates.at(-1) ?? null,
    exportedAt: exportedAt ?? document.savedAt,
    schemaVersion: document.version,
    notes,
  };
}
