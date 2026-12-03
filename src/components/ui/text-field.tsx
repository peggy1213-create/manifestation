'use client';

import { useId, type InputHTMLAttributes } from 'react';

export interface FieldShellProps {
  label: string;
  /** A quiet line under the label: what to write, in one breath. */
  hint?: string;
  /** Shown instead of the hint, and announced. Never scolding. */
  error?: string;
}

export function TextField({
  label,
  hint,
  error,
  className = '',
  ...rest
}: FieldShellProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-ink/70 text-sm">
          {hint}
        </p>
      ) : null}
      <input
        id={id}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className={`bg-paper border-ink/55 focus:border-terracotta-strong min-h-11 rounded-xl border px-4 text-base ${
          error ? 'border-terracotta-strong' : ''
        }`}
        {...rest}
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm font-bold">
          {error}
        </p>
      ) : null}
    </div>
  );
}
