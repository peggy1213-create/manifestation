import type { ReactNode } from 'react';

/**
 * Nothing here yet. Says what to do next, never what was not done.
 */
export function EmptyState({
  title,
  body,
  action,
}: {
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="border-kraft/50 flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-10 text-center">
      <p className="text-lg font-bold">{title}</p>
      {body ? <p className="text-ink/70 max-w-sm text-sm">{body}</p> : null}
      {action}
    </div>
  );
}
