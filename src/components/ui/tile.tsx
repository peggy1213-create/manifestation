import type { ReactNode } from 'react';

/**
 * A tile on the 顯化板. Process tiles — the repeatable steps — get the space
 * and the terracotta; an outcome tile is allowed, but one, and it reads quieter
 * than the steps around it (CLAUDE.md: process over outcome).
 */
export function Tile({
  children,
  label,
  caption,
  index,
  tone = 'process',
  className = '',
}: {
  children?: ReactNode;
  label: ReactNode;
  caption?: ReactNode;
  /** 1-based step number, drawn as a path dot. */
  index?: number;
  tone?: 'process' | 'outcome';
  className?: string;
}) {
  const process = tone === 'process';

  return (
    <article
      className={`flex min-h-32 flex-col rounded-2xl border p-4 ${
        process
          ? 'border-terracotta/40 bg-terracotta/10'
          : 'border-kraft/50 bg-paper-2 notebook-margin ps-5'
      } ${className}`}
    >
      {index !== undefined ? (
        <span
          aria-hidden
          className="bg-terracotta-strong text-on-accent font-numeric mb-2 inline-flex size-6 items-center justify-center rounded-full text-xs font-bold tabular-nums"
        >
          {index}
        </span>
      ) : null}
      <h3 className="leading-snug font-bold">{label}</h3>
      {caption ? <p className="text-ink/70 mt-1 text-sm">{caption}</p> : null}
      {children ? <div className="mt-3">{children}</div> : null}
    </article>
  );
}
