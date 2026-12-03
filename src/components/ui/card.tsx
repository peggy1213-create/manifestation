import type { ReactNode } from 'react';

/**
 * A page torn from the notebook: paper-2, a kraft hairline, and optionally the
 * margin line down its leading edge.
 */
export function Card({
  children,
  title,
  caption,
  margin = false,
  className = '',
}: {
  children?: ReactNode;
  title?: ReactNode;
  caption?: ReactNode;
  margin?: boolean;
  className?: string;
}) {
  return (
    <section
      className={`bg-paper-2 border-kraft/50 rounded-2xl border p-5 ${
        margin ? 'notebook-margin ps-6' : ''
      } ${className}`}
    >
      {title ? <h3 className="text-lg leading-snug font-bold">{title}</h3> : null}
      {caption ? <p className="text-ink/70 mt-1 text-sm">{caption}</p> : null}
      {children ? <div className={title || caption ? 'mt-4' : ''}>{children}</div> : null}
    </section>
  );
}
