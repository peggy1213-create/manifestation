import type { ButtonHTMLAttributes, ReactNode } from 'react';

/**
 * A small pill: a cue, a 小行動, a filter. Selected chips carry the honey
 * swipe's colour rather than the accent, so a row of them stays quiet.
 */
export function Chip({
  children,
  selected = false,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm ${
        selected
          ? 'bg-honey text-on-honey border-transparent font-bold'
          : 'border-ink/55 text-ink hover:border-ink bg-transparent'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** The same shape with no interaction, for reading back what someone wrote. */
export function ChipTag({ children }: { children: ReactNode }) {
  return (
    <span className="border-kraft/60 text-ink/80 inline-flex items-center rounded-full border px-3 py-1 text-sm">
      {children}
    </span>
  );
}
