import type { ReactNode } from 'react';
import type { TileColour } from '@/core/board';

/**
 * A tile on the 顯化板. Process tiles — the repeatable steps — get the space
 * and the terracotta; an outcome tile is allowed, but one, and it reads quieter
 * than the steps around it (CLAUDE.md: process over outcome).
 *
 * `colour` is what someone picks for their own tile. Honey is filled rather
 * than tinted, and carries --ink-on-honey: honey never inverts, so ink on it is
 * the only pairing that holds in both light and dark.
 */
export interface TileSkin {
  box: string;
  caption: string;
}

export const tileSkins: Record<TileColour, TileSkin> = {
  terracotta: { box: 'border-terracotta/40 bg-terracotta/10', caption: 'text-ink/70' },
  honey: { box: 'border-honey bg-honey text-on-honey', caption: 'text-on-honey' },
  kraft: { box: 'border-kraft bg-kraft/20', caption: 'text-ink/70' },
  paper: { box: 'border-kraft/50 bg-paper-2 notebook-margin ps-5', caption: 'text-ink/70' },
};

export function Tile({
  children,
  label,
  caption,
  index,
  tone = 'process',
  colour,
  actions,
  className = '',
}: {
  children?: ReactNode;
  label: ReactNode;
  caption?: ReactNode;
  /** 1-based step number, drawn as a path dot. */
  index?: number;
  tone?: 'process' | 'outcome';
  /** Overrides `tone` when someone has picked a colour for this tile. */
  colour?: TileColour;
  /** Edit, move and remove, laid out along the foot of the tile. */
  actions?: ReactNode;
  className?: string;
}) {
  const skin = tileSkins[colour ?? (tone === 'process' ? 'terracotta' : 'paper')];

  return (
    <article className={`flex min-h-32 flex-col rounded-2xl border p-4 ${skin.box} ${className}`}>
      {index !== undefined ? (
        <span
          aria-hidden
          className="bg-terracotta-strong text-on-accent font-numeric mb-2 inline-flex size-6 items-center justify-center rounded-full text-xs font-bold tabular-nums"
        >
          {index}
        </span>
      ) : null}
      <h3 className="leading-snug font-bold">{label}</h3>
      {caption ? <p className={`mt-1 text-sm ${skin.caption}`}>{caption}</p> : null}
      {children ? <div className="mt-3">{children}</div> : null}
      {/* The row wraps rather than squeezing: at two tiles across a phone's
          width, four 44px targets do not fit on one line in every language. */}
      {actions ? (
        <div className="-mx-1 mt-auto flex flex-wrap items-center gap-x-1 pt-3">{actions}</div>
      ) : null}
    </article>
  );
}
