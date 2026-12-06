'use client';

import { useId, type CSSProperties } from 'react';
import {
  jarGeometry,
  marbleOpacity,
  placeMarble,
  swirlSeed,
  type MarbleKind,
  type MarblePlacement,
} from '@/core/marbles';

export interface JarMarble {
  id: string;
  kind: MarbleKind;
  /** Whether it carries a note — the small white dot. */
  hasNote: boolean;
  /** Date, kind and note as one line, which is this marble's whole label. */
  label: string;
}

const { width: W, height: H } = jarGeometry;

/**
 * The glass. Neck and shoulders at the top, straight sides, a rounded base.
 * Drawn a little outside `interior`, so the pile never touches the wall.
 */
const GLASS =
  'M 72 14 L 72 34 C 72 46 22 50 22 80 L 22 186 C 22 204 36 208 54 208 ' +
  'L 146 208 C 164 208 178 204 178 186 L 178 80 C 178 50 128 46 128 34 L 128 14 Z';

const fillVariable: Record<MarbleKind, string> = {
  promise: 'var(--marble-promise)',
  practice: 'var(--marble-practice)',
  rehearsal: 'var(--marble-rehearsal)',
};

/** The swirl inside a marble: one S through the middle, turned per marble. */
function swirl({ x, y, r }: MarblePlacement): string {
  return [
    `M ${x - r * 0.62} ${y + r * 0.22}`,
    `C ${x - r * 0.22} ${y - r * 0.58}`,
    `${x + r * 0.28} ${y + r * 0.52}`,
    `${x + r * 0.64} ${y - r * 0.2}`,
  ].join(' ');
}

interface MarbleIndexStyle extends CSSProperties {
  '--marble-index'?: number;
}

/**
 * One jar, drawn from the pile up.
 *
 * The SVG is `aria-hidden`: it is a picture. What a screen reader and a
 * keyboard get instead is a real list of real buttons laid over it, one per
 * marble, each named with its own date, kind and note. That is why a marble is
 * reachable by Tab at all, and why the focus ring is the browser's own.
 *
 * At 375px the jar runs the full width of the screen, which puts each marble at
 * about 45px across — a touch target in its own right, in a pile that would
 * have no room for 44px boxes laid out any other way.
 */
export function Jar({
  marbles,
  label,
  sealed = false,
  /** Ids that have just landed; these are the ones that drop and bounce. */
  dropping = [],
  selectedId = null,
  onSelect,
}: {
  marbles: readonly JarMarble[];
  /** What the jar as a whole says to a screen reader. */
  label: string;
  sealed?: boolean;
  dropping?: readonly string[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const id = useId();
  const sheen = `${id}-sheen`;
  const shade = `${id}-shade`;
  const glassLight = `${id}-glass`;
  const placed = marbles.map((marble, index) => ({ marble, at: placeMarble(index) }));
  const interactive = onSelect !== undefined;

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 420, aspectRatio: `${W} / ${H}` }}>
      <svg
        aria-hidden
        viewBox={`0 0 ${W} ${H}`}
        className="absolute inset-0 size-full overflow-visible"
      >
        <defs>
          <radialGradient id={sheen} cx="32%" cy="26%" r="44%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={shade} cx="50%" cy="50%" r="50%">
            <stop offset="62%" stopColor="var(--marble-edge)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--marble-edge)" stopOpacity="0.34" />
          </radialGradient>
          <linearGradient id={glassLight} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.3" />
            <stop offset="22%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="78%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.16" />
          </linearGradient>
          {/* Marbles are clipped to the glass, so one dropping in from above
              appears at the neck rather than floating over the page. */}
          <clipPath id={`${id}-inside`}>
            <path d={GLASS} />
          </clipPath>
        </defs>

        <path d={GLASS} fill="var(--jar-glass)" stroke="var(--kraft)" strokeWidth="2.5" />

        <g clipPath={`url(#${id}-inside)`}>
          {placed.map(({ marble, at }) => {
            const dropIndex = dropping.indexOf(marble.id);
            const style: MarbleIndexStyle = dropIndex >= 0 ? { '--marble-index': dropIndex } : {};

            return (
              <g
                key={marble.id}
                className={dropIndex >= 0 ? 'marble-drop' : undefined}
                style={style}
              >
                <circle
                  cx={at.x}
                  cy={at.y}
                  r={at.r}
                  fill={fillVariable[marble.kind]}
                  fillOpacity={marbleOpacity[marble.kind]}
                  stroke="var(--marble-edge)"
                  strokeOpacity="0.55"
                  strokeWidth="0.9"
                />
                <circle cx={at.x} cy={at.y} r={at.r} fill={`url(#${shade})`} />
                <path
                  d={swirl(at)}
                  fill="none"
                  stroke="var(--marble-edge)"
                  strokeOpacity="0.2"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  transform={`rotate(${swirlSeed(marble.id)} ${at.x} ${at.y})`}
                />
                <circle cx={at.x} cy={at.y} r={at.r} fill={`url(#${sheen})`} />
                {marble.hasNote ? (
                  <circle
                    cx={at.x + at.r * 0.42}
                    cy={at.y + at.r * 0.44}
                    r={at.r * 0.22}
                    fill="#ffffff"
                    stroke="var(--marble-edge)"
                    strokeWidth="0.8"
                  />
                ) : null}
                {selectedId === marble.id ? (
                  <circle
                    cx={at.x}
                    cy={at.y}
                    r={at.r + 2.4}
                    fill="none"
                    stroke="var(--marble-edge)"
                    strokeWidth="1.6"
                  />
                ) : null}
              </g>
            );
          })}
        </g>

        {/* Glass in front of the marbles, which is what makes it glass. */}
        <path d={GLASS} fill={`url(#${glassLight})`} pointerEvents="none" />
        <path d={GLASS} fill="none" stroke="var(--kraft)" strokeWidth="2.5" pointerEvents="none" />
        <rect
          x="64"
          y="5"
          width="72"
          height="13"
          rx="6.5"
          fill="var(--jar-glass)"
          stroke="var(--kraft)"
          strokeWidth="2.5"
        />
        {sealed ? (
          <g>
            <rect
              x="57"
              y="1"
              width="86"
              height="18"
              rx="5"
              fill="var(--kraft)"
              stroke="var(--marble-edge)"
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
            <line
              x1="65"
              y1="10"
              x2="135"
              y2="10"
              stroke="var(--marble-edge)"
              strokeOpacity="0.2"
              strokeWidth="1.2"
            />
          </g>
        ) : null}
      </svg>

      {interactive ? (
        <ul aria-label={label} className="absolute inset-0 m-0 list-none p-0">
          {placed.map(({ marble, at }) => (
            <li
              key={marble.id}
              className="absolute"
              style={{
                left: `${((at.x - at.r) / W) * 100}%`,
                top: `${((at.y - at.r) / H) * 100}%`,
                width: `${((at.r * 2) / W) * 100}%`,
                height: `${((at.r * 2) / H) * 100}%`,
              }}
            >
              <button
                type="button"
                className="size-full cursor-pointer rounded-full"
                onClick={() => onSelect?.(marble.id)}
                onFocus={() => onSelect?.(marble.id)}
              >
                <span className="sr-only">{marble.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );
}
