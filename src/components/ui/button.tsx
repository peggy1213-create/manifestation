import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

/**
 * Buttons are 44px tall at every size (CLAUDE.md: touch targets), and the
 * primary fill is terracotta-strong, never terracotta: terracotta is reserved
 * for path dots, tiles, marks and large headings, and white on it reaches only
 * 3.5:1 — short of AA for button-sized text.
 *
 * Terracotta-strong as *text* passes AA on paper (4.67:1) but not on paper-2
 * (4.14:1), so a ghost button belongs on the page, not inside a Card.
 */
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-terracotta-strong text-on-accent font-bold hover:opacity-90',
  secondary: 'bg-paper-2 text-ink border border-ink/55 hover:border-ink',
  // No fill change on hover: terracotta-strong text reaches only 4.14:1 on
  // paper-2, so accent text stays on paper. Underline carries the hover.
  ghost: 'text-terracotta-strong hover:underline',
};

export function buttonClasses(variant: ButtonVariant = 'primary', extra = ''): string {
  return [
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-base',
    // Tailwind v4's preflight gives buttons `cursor: default`, so without this
    // every button on the site reads as inert: the pointer never changes and
    // nothing says it can be pressed.
    'cursor-pointer transition-opacity disabled:cursor-not-allowed disabled:opacity-50',
    variants[variant],
    extra,
  ]
    .filter(Boolean)
    .join(' ');
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Stretches to the column width, which is what a phone layout usually wants. */
  block?: boolean;
}

export function Button({ variant = 'primary', block = false, className, ...rest }: ButtonProps) {
  return (
    <button
      type={rest.type ?? 'button'}
      className={buttonClasses(variant, [block ? 'w-full' : '', className ?? ''].join(' '))}
      {...rest}
    />
  );
}
