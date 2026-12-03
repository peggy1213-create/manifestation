import type { ReactNode } from 'react';

/**
 * Nothing here yet. Says what to do next, never what was not done.
 *
 * `note` is for the case where the action exists but cannot be taken yet: a
 * disabled button on its own reads as broken, so the reason sits under it.
 */
export function EmptyState({
  title,
  body,
  action,
  note,
}: {
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="border-kraft/50 flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-10 text-center">
      <p className="text-lg font-bold">{title}</p>
      {body ? <p className="text-ink/70 max-w-sm text-sm">{body}</p> : null}
      {action}
      {note ? <p className="text-ink/70 text-xs">{note}</p> : null}
    </div>
  );
}
