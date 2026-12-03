'use client';

import { useId, useState, type TextareaHTMLAttributes } from 'react';
import type { FieldShellProps } from './text-field';

/**
 * The field someone writes a 願望 or a 足跡 in. The counter only appears once
 * there is a limit, and it counts up rather than down: nothing here is a
 * countdown (CLAUDE.md, "Kind tracking").
 */
export function TextArea({
  label,
  hint,
  error,
  className = '',
  rows = 4,
  onChange,
  ...rest
}: FieldShellProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  const initial = String(rest.value ?? rest.defaultValue ?? '').length;
  const [length, setLength] = useState(initial);
  const describedBy =
    [error ? `${id}-error` : hint ? `${id}-hint` : null, rest.maxLength ? `${id}-count` : null]
      .filter(Boolean)
      .join(' ') || undefined;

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
      <textarea
        id={id}
        rows={rows}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        onChange={(event) => {
          setLength(event.target.value.length);
          onChange?.(event);
        }}
        className={`bg-paper border-ink/55 focus:border-terracotta-strong resize-y rounded-xl border px-4 py-3 text-base leading-relaxed ${
          error ? 'border-terracotta-strong' : ''
        }`}
        {...rest}
      />
      <div className="flex items-start justify-between gap-3">
        {error ? (
          <p id={`${id}-error`} className="text-sm font-bold">
            {error}
          </p>
        ) : (
          <span />
        )}
        {rest.maxLength ? (
          <p id={`${id}-count`} className="text-ink/70 font-numeric text-sm tabular-nums">
            {length} / {rest.maxLength}
          </p>
        ) : null}
      </div>
    </div>
  );
}
