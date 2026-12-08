import { isIsoDate } from '@/core/date';
import { isMarbleKind } from '@/core/jar';
import { defaultSettings, type Backup, type Checkin, type Manifestation } from './types';

/**
 * Reading a backup file someone chose off their own phone.
 *
 * The file is the one thing in this app that did not come from our own code: it
 * can be last year's export, another app's JSON, or a file someone opened in a
 * text editor and saved badly. So nothing is trusted — every record is checked
 * field by field, and anything that does not hold up is dropped rather than
 * stored and crashed on later.
 */
export type ParseResult =
  | { ok: true; backup: Backup; dropped: number }
  | { ok: false; reason: 'notJson' | 'notOurs' | 'tooNew' };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number): string | null {
  return typeof value === 'string' && value.length <= max ? value : null;
}

function manifestationFrom(value: unknown, userId: string): Manifestation | null {
  if (!isRecord(value)) return null;
  const woop = isRecord(value.woop) ? value.woop : null;
  const plan = woop && isRecord(woop.plan) ? woop.plan : null;
  const id = text(value.id, 128);
  const startDate = text(value.startDate, 10);

  if (!id || !woop || !plan || !startDate || !isIsoDate(startDate)) return null;

  const wish = text(woop.wish, 2000);
  const outcome = text(woop.outcome, 2000);
  const obstacle = text(woop.obstacle, 2000);
  const cue = text(plan.cue, 2000);
  const action = text(plan.action, 2000);
  if (wish === null || outcome === null || obstacle === null || cue === null || action === null) {
    return null;
  }

  return {
    id,
    // The backup's own userId is ignored: a file restored on this device
    // belongs to whoever is restoring it, and trusting the file's value would
    // store records nothing can then read.
    userId,
    woop: { wish, outcome, obstacle, plan: { cue, action } },
    startDate,
    createdAt: text(value.createdAt, 64) ?? new Date().toISOString(),
  };
}

function checkinFrom(value: unknown, userId: string): Checkin | null {
  if (!isRecord(value)) return null;
  const id = text(value.id, 128);
  const manifestationId = text(value.manifestationId, 128);
  const date = text(value.date, 10);
  const note = text(value.note, 5000);

  if (!id || !manifestationId || !date || !isIsoDate(date) || note === null) return null;
  if (!isMarbleKind(value.kind)) return null;

  return { id, userId, manifestationId, date, kind: value.kind, note };
}

/**
 * `raw` as a backup this device can restore, or why it cannot be.
 *
 * `dropped` counts records that did not hold up. A restore that quietly loses
 * three footprints must say so: the Settings page shows the number.
 */
export function parseBackup(raw: string, userId: string): ParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'notJson' };
  }

  if (!isRecord(parsed) || parsed.app !== 'clearpath') return { ok: false, reason: 'notOurs' };
  if (typeof parsed.version !== 'number') return { ok: false, reason: 'notOurs' };
  if (parsed.version > 1) return { ok: false, reason: 'tooNew' };

  const rawManifestations = Array.isArray(parsed.manifestations) ? parsed.manifestations : [];
  const rawCheckins = Array.isArray(parsed.checkins) ? parsed.checkins : [];

  const manifestations = rawManifestations
    .map((record) => manifestationFrom(record, userId))
    .filter((record): record is Manifestation => record !== null);

  const known = new Set(manifestations.map((record) => record.id));
  const checkins = rawCheckins
    .map((record) => checkinFrom(record, userId))
    .filter((record): record is Checkin => record !== null)
    // A footprint whose 顯化 did not survive has nowhere to live.
    .filter((record) => known.has(record.manifestationId));

  const settings = isRecord(parsed.settings)
    ? { soundOn: parsed.settings.soundOn === true }
    : defaultSettings;

  return {
    ok: true,
    dropped: rawManifestations.length - manifestations.length + rawCheckins.length - checkins.length,
    backup: {
      app: 'clearpath',
      version: 1,
      exportedAt: text(parsed.exportedAt, 64) ?? new Date().toISOString(),
      manifestations,
      checkins,
      settings,
    },
  };
}

/** The file name a backup is offered under: sorts by date, says what it is. */
export function backupFileName(today: string): string {
  return `clearpath-backup-${today}.json`;
}
