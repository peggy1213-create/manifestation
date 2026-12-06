import type { Backup, ClearPathStore } from '@/storage/types';

/**
 * The backup file (備份檔).
 *
 * Nothing leaves the device unless the person asks for it, and when they do it
 * goes to their own disk and nowhere else: a Blob and a download, no upload, no
 * endpoint. That is the whole feature.
 */
export async function writeBackupFile(store: ClearPathStore, userId: string): Promise<string> {
  const backup = await store.exportAll(userId);
  const name = `clearpath-${backup.savedAt.slice(0, 10)}.json`;
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
  );
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
  return name;
}

/** Reads a file the person picked, or null when it is not one of ours. */
export async function readBackupFile(file: File): Promise<Backup | null> {
  try {
    const parsed: unknown = JSON.parse(await file.text());
    if (!parsed || typeof parsed !== 'object') return null;
    const candidate = parsed as Partial<Backup>;
    if (candidate.app !== 'clearpath' || candidate.version !== 1) return null;
    if (
      !Array.isArray(candidate.manifestations) ||
      !Array.isArray(candidate.marbles) ||
      !Array.isArray(candidate.jars)
    ) {
      return null;
    }
    return {
      app: 'clearpath',
      version: 1,
      savedAt: typeof candidate.savedAt === 'string' ? candidate.savedAt : '',
      manifestations: candidate.manifestations,
      marbles: candidate.marbles,
      jars: candidate.jars,
      preferences: candidate.preferences ?? null,
    };
  } catch {
    return null;
  }
}
