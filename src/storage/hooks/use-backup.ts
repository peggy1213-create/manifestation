'use client';

import { useCallback, useState } from 'react';
import { useToday } from '@/components/viewer-time-zone';
import { backupFileName, exportBackup, readBackup, type BackupPreview } from '../backup';
import type { ClearPathDocument } from '../schema';
import { useStore } from './use-store';

export interface UseBackup {
  /** The whole document as a file the person keeps. */
  exportFile: () => { name: string; text: string; type: string };
  /** Reads a chosen file and holds the preview; replaces nothing yet. */
  review: (text: string) => void;
  preview: BackupPreview | null;
  /** Set when a file could not be read, with copy in both locales. */
  problem: { messageKey: string; message: string; details: string[] } | null;
  /** Replaces everything with the reviewed file. Only after a preview. */
  confirm: () => void;
  cancel: () => void;
}

export function useBackup(): UseBackup {
  const store = useStore();
  const today = useToday();
  const [pending, setPending] = useState<ClearPathDocument | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [problem, setProblem] = useState<UseBackup['problem']>(null);

  const review = useCallback((text: string) => {
    const result = readBackup(text);
    if (!result.ok) {
      setPending(null);
      setPreview(null);
      setProblem({
        messageKey: result.error.messageKey,
        message: result.error.message,
        details: result.problems,
      });
      return;
    }
    setProblem(null);
    setPending(result.document);
    setPreview(result.preview);
  }, []);

  const cancel = useCallback(() => {
    setPending(null);
    setPreview(null);
    setProblem(null);
  }, []);

  const confirm = useCallback(() => {
    if (!pending) return;
    store.replaceAll(pending);
    setPending(null);
    setPreview(null);
  }, [pending, store]);

  const exportFile = useCallback(
    () => ({
      name: backupFileName(today),
      text: exportBackup(store.snapshot(), new Date().toISOString()),
      type: 'application/json',
    }),
    [store, today],
  );

  return { exportFile, review, preview, problem, confirm, cancel };
}
