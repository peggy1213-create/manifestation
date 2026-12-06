/**
 * When to mention a backup file (備份檔).
 *
 * Nothing written here leaves the device (CLAUDE.md, "Private by default"),
 * which is also the risk: clear the browser and the jar is gone. So the app
 * says so twice, quietly — once when there is enough in the jar to be worth
 * keeping, and again on the settings page if a backup has gone stale. Never on
 * the main screen, never as a warning, never more than once unprompted.
 */
import { daysBetween, type IsoDate } from './date';

/** Days with marbles before the one-time card appears. */
export const BACKUP_SUGGEST_AFTER_DAYS = 7;

/** Days since the last backup before settings mentions it again. */
export const BACKUP_STALE_AFTER_DAYS = 14;

export interface BackupState {
  /** Distinct days this person has put a marble in. */
  daysWithMarbles: number;
  /** The day the card was last shown, so it is shown once and not again. */
  cardSeenOn: IsoDate | null;
  /** The day a backup file was last written. */
  lastBackupOn: IsoDate | null;
}

/**
 * The one-time card: enough days behind them to be worth keeping, never backed
 * up, and not already offered.
 */
export function shouldSuggestBackup(state: BackupState): boolean {
  if (state.cardSeenOn !== null) return false;
  if (state.lastBackupOn !== null) return false;
  return state.daysWithMarbles >= BACKUP_SUGGEST_AFTER_DAYS;
}

/** Days since the last backup, or null when there has never been one. */
export function daysSinceBackup(state: BackupState, today: IsoDate): number | null {
  if (state.lastBackupOn === null) return null;
  return Math.max(0, daysBetween(state.lastBackupOn, today));
}

/**
 * The quiet line in settings. Shown when a backup exists but has gone stale,
 * or when there are marbles and there has never been one.
 */
export function shouldRemindAboutBackup(state: BackupState, today: IsoDate): boolean {
  if (state.daysWithMarbles === 0) return false;
  const since = daysSinceBackup(state, today);
  if (since === null) return true;
  return since >= BACKUP_STALE_AFTER_DAYS;
}
