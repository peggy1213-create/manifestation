import { describe, expect, it } from 'vitest';
import { backupFileName, parseBackup } from './backup';
import type { Backup } from './types';

const good: Backup = {
  app: 'clearpath',
  version: 1,
  exportedAt: '2026-12-07T09:00:00.000Z',
  manifestations: [
    {
      id: 'm1',
      userId: 'someone-else',
      woop: {
        wish: '每週跑三次',
        outcome: '睡得比較好',
        obstacle: '下班太累',
        plan: { cue: '下班回到家', action: '換上跑鞋' },
      },
      startDate: '2026-12-01',
      createdAt: '2026-12-01T00:00:00.000Z',
    },
  ],
  checkins: [
    {
      id: 'c1',
      userId: 'someone-else',
      manifestationId: 'm1',
      date: '2026-12-02',
      kind: 'step',
      note: '走了十分鐘',
    },
  ],
  settings: { soundOn: true },
};

function parse(value: unknown) {
  return parseBackup(JSON.stringify(value), 'me');
}

describe('parseBackup', () => {
  it('reads a file we wrote', () => {
    const result = parse(good);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dropped).toBe(0);
    expect(result.backup.manifestations).toHaveLength(1);
    expect(result.backup.checkins).toHaveLength(1);
    expect(result.backup.settings).toEqual({ soundOn: true });
  });

  it('makes the restored records belong to whoever is restoring them', () => {
    const result = parse(good);
    if (!result.ok) throw new Error('expected a readable backup');
    expect(result.backup.manifestations[0]?.userId).toBe('me');
    expect(result.backup.checkins[0]?.userId).toBe('me');
  });

  it('says plainly when the file is not JSON at all', () => {
    expect(parseBackup('this is my diary', 'me')).toEqual({ ok: false, reason: 'notJson' });
  });

  it('says plainly when the file is some other app JSON', () => {
    expect(parse({ hello: 'world' })).toEqual({ ok: false, reason: 'notOurs' });
    expect(parse({ app: 'something-else', version: 1 })).toEqual({ ok: false, reason: 'notOurs' });
    expect(parse({ app: 'clearpath' })).toEqual({ ok: false, reason: 'notOurs' });
  });

  it('refuses a file from a newer version of the app', () => {
    // Better to say "this backup is newer than this app" than to silently drop
    // whatever that version added.
    expect(parse({ ...good, version: 2 })).toEqual({ ok: false, reason: 'tooNew' });
  });

  it('drops a broken record and counts it rather than storing it', () => {
    const result = parse({
      ...good,
      manifestations: [...good.manifestations, { id: 'm2', startDate: 'not-a-date' }],
      checkins: [...good.checkins, { id: 'c2', manifestationId: 'm1', date: '2026-13-45' }],
    });
    if (!result.ok) throw new Error('expected a readable backup');
    expect(result.backup.manifestations).toHaveLength(1);
    expect(result.backup.checkins).toHaveLength(1);
    expect(result.dropped).toBe(2);
  });

  it('drops a marble whose kind is not one of ours', () => {
    const result = parse({
      ...good,
      checkins: [{ ...good.checkins[0], kind: 'streak' }],
    });
    if (!result.ok) throw new Error('expected a readable backup');
    expect(result.backup.checkins).toEqual([]);
    expect(result.dropped).toBe(1);
  });

  it('drops a footprint whose 顯化 did not survive', () => {
    const result = parse({
      ...good,
      checkins: [{ ...good.checkins[0], manifestationId: 'gone' }],
    });
    if (!result.ok) throw new Error('expected a readable backup');
    expect(result.backup.checkins).toEqual([]);
  });

  it('survives arrays that are not arrays', () => {
    const result = parse({ ...good, manifestations: null, checkins: 'nope', settings: 7 });
    if (!result.ok) throw new Error('expected a readable backup');
    expect(result.backup.manifestations).toEqual([]);
    expect(result.backup.checkins).toEqual([]);
    expect(result.backup.settings).toEqual({ soundOn: false });
  });
});

describe('backupFileName', () => {
  it('says what it is and sorts by date', () => {
    expect(backupFileName('2026-12-07')).toBe('clearpath-backup-2026-12-07.json');
  });
});
