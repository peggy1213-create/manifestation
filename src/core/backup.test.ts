import { describe, expect, it } from 'vitest';
import {
  BACKUP_STALE_AFTER_DAYS,
  BACKUP_SUGGEST_AFTER_DAYS,
  daysSinceBackup,
  shouldRemindAboutBackup,
  shouldSuggestBackup,
  type BackupState,
} from './backup';

const fresh: BackupState = { daysWithMarbles: 0, cardSeenOn: null, lastBackupOn: null };

describe('the one-time card', () => {
  it('waits until there is a week of days behind them', () => {
    expect(shouldSuggestBackup({ ...fresh, daysWithMarbles: 6 })).toBe(false);
    expect(shouldSuggestBackup({ ...fresh, daysWithMarbles: BACKUP_SUGGEST_AFTER_DAYS })).toBe(
      true,
    );
  });

  it('is shown once and then never again', () => {
    expect(shouldSuggestBackup({ ...fresh, daysWithMarbles: 20, cardSeenOn: '2026-12-01' })).toBe(
      false,
    );
  });

  it('stays away from someone who already has a backup', () => {
    expect(shouldSuggestBackup({ ...fresh, daysWithMarbles: 20, lastBackupOn: '2026-11-01' })).toBe(
      false,
    );
  });
});

describe('the quiet reminder in settings', () => {
  it('says nothing to an empty jar', () => {
    expect(shouldRemindAboutBackup(fresh, '2026-12-06')).toBe(false);
  });

  it('mentions it when there has never been a backup', () => {
    expect(shouldRemindAboutBackup({ ...fresh, daysWithMarbles: 2 }, '2026-12-06')).toBe(true);
  });

  it('waits a fortnight after a backup before mentioning it again', () => {
    const backed: BackupState = {
      daysWithMarbles: 9,
      cardSeenOn: '2026-11-01',
      lastBackupOn: '2026-11-25',
    };
    expect(shouldRemindAboutBackup(backed, '2026-12-05')).toBe(false);
    expect(daysSinceBackup(backed, '2026-12-05')).toBe(10);
    expect(shouldRemindAboutBackup(backed, '2026-12-09')).toBe(true);
    expect(daysSinceBackup(backed, '2026-12-09')).toBe(BACKUP_STALE_AFTER_DAYS);
  });

  it('reads a clock set back as today, not as a negative age', () => {
    const backed: BackupState = {
      daysWithMarbles: 3,
      cardSeenOn: null,
      lastBackupOn: '2026-12-10',
    };
    expect(daysSinceBackup(backed, '2026-12-06')).toBe(0);
  });

  it('has no age to report before the first backup', () => {
    expect(daysSinceBackup(fresh, '2026-12-06')).toBeNull();
  });
});
