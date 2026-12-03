/**
 * Why storage could not do what was asked. Each kind has copy in both locales
 * under `storage.problem.<kind>`; `message` carries the zh-TW line so a thrown
 * error is readable even where next-intl is not in reach (a console, a catch
 * in a plain module).
 */
export type StorageProblemKind =
  | 'unavailable'
  | 'blocked'
  | 'quota'
  | 'unreadable'
  | 'tooNew'
  | 'invalidBackup';

const messages: Record<StorageProblemKind, string> = {
  unavailable: '這個瀏覽器沒有可以存資料的地方，你寫的東西離開頁面後就不會留著。',
  blocked:
    '瀏覽器把這個網站的資料關起來了（無痕視窗常常這樣）。你還是可以寫，但離開頁面後不會留著。',
  quota: '裝置上可以存的空間滿了。先匯出一份備份檔，再刪掉一些舊的顯化，就能繼續記下今天。',
  unreadable: '存著的資料讀不出來，所以先從空的開始。原本的資料還在瀏覽器裡，沒有被蓋掉。',
  tooNew: '這份資料是比較新的版本寫的。先不動它，請把網頁重新整理成最新版再試一次。',
  invalidBackup: '這個檔案看起來不是顯化的備份檔，所以沒有匯入任何東西。',
};

/** Translation key for the same line, so the UI can show it in either locale. */
export function storageProblemKey(kind: StorageProblemKind): string {
  return `storage.problem.${kind}`;
}

export class StorageError extends Error {
  readonly kind: StorageProblemKind;
  readonly messageKey: string;

  constructor(kind: StorageProblemKind, cause?: unknown) {
    super(messages[kind], cause === undefined ? undefined : { cause });
    this.name = 'StorageError';
    this.kind = kind;
    this.messageKey = storageProblemKey(kind);
  }
}

export function isStorageError(value: unknown): value is StorageError {
  return value instanceof StorageError;
}

/** The several shapes a full disk arrives in across browsers. */
export function isQuotaError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const { name, code } = error as { name?: unknown; code?: unknown };
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    name === 'QUOTA_EXCEEDED_ERR' ||
    code === 22 ||
    code === 1014
  );
}
