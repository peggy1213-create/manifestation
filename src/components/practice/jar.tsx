import { jarLayout } from '@/core/jar-layout';
import { JAR_CAPACITY, type MarbleKind } from '@/core/jar';

/** Marble colours, by what the marble was for. The three live in one place so
 * the jar, the legend and the canvas share picture cannot drift apart. */
export const marbleColour: Record<MarbleKind, string> = {
  step: 'var(--terracotta)',
  rehearsal: 'var(--honey)',
  adjust: 'var(--kraft)',
};

/** The inside of the jar, in the SVG's own coordinates. */
const inside = { x: 17, y: 40, width: 86, height: 98 };

/**
 * 彈珠罐 — the jar, drawn.
 *
 * It only ever shows what is there. There is no ghost outline of the marbles
 * still to come and no percentage: an empty jar is a jar at the start, not a
 * jar that is 0% of the way to anything (CLAUDE.md, "Kind tracking").
 */
export function Jar({
  kinds,
  label,
  capacity = JAR_CAPACITY,
  className = '',
}: {
  /** The marbles in this jar, oldest first. */
  kinds: readonly MarbleKind[];
  /** What a screen reader says instead of the drawing. */
  label: string;
  capacity?: number;
  className?: string;
}) {
  const spots = jarLayout(kinds, capacity);

  return (
    <svg
      viewBox="0 0 120 150"
      role="img"
      aria-label={label}
      className={className}
      // The drawing carries no information the label does not, so it never
      // becomes the only way to read the jar.
      focusable="false"
    >
      {/* The rim, then the body: two strokes rather than one path, so the
          glass reads as glass at 48px as well as at 400px. */}
      <rect
        x="26"
        y="12"
        width="68"
        height="12"
        rx="5"
        fill="var(--paper-2)"
        stroke="var(--kraft)"
        strokeWidth="2"
      />
      <path
        d="M30 24 h60 a12 12 0 0 1 12 12 v94 a12 12 0 0 1 -12 12 h-60 a12 12 0 0 1 -12 -12 v-94 a12 12 0 0 1 12 -12 z"
        fill="var(--paper-2)"
        stroke="var(--kraft)"
        strokeWidth="2"
      />

      {spots.map((spot, index) => (
        <circle
          key={index}
          cx={inside.x + spot.x * inside.width}
          cy={inside.y + spot.y * inside.height}
          r={spot.r * inside.width}
          fill={marbleColour[spot.kind]}
          stroke="var(--ink)"
          strokeOpacity="0.18"
        />
      ))}
    </svg>
  );
}

/** A filled jar on the shelf: small, closed, and quietly proud. */
export function ShelfJar({ label, className = '' }: { label: string; className?: string }) {
  const spots = jarLayout(
    Array.from({ length: JAR_CAPACITY }, (_, index): MarbleKind =>
      index % 3 === 0 ? 'rehearsal' : index % 7 === 0 ? 'adjust' : 'step',
    ),
  );

  return (
    <svg viewBox="0 0 120 150" role="img" aria-label={label} className={className} focusable="false">
      <rect
        x="26"
        y="12"
        width="68"
        height="12"
        rx="5"
        fill="var(--terracotta)"
        fillOpacity="0.25"
        stroke="var(--kraft)"
        strokeWidth="2"
      />
      <path
        d="M30 24 h60 a12 12 0 0 1 12 12 v94 a12 12 0 0 1 -12 12 h-60 a12 12 0 0 1 -12 -12 v-94 a12 12 0 0 1 12 -12 z"
        fill="var(--paper-2)"
        stroke="var(--kraft)"
        strokeWidth="2"
      />
      {spots.map((spot, index) => (
        <circle
          key={index}
          cx={inside.x + spot.x * inside.width}
          cy={inside.y + spot.y * inside.height}
          r={spot.r * inside.width}
          fill={marbleColour[spot.kind]}
          stroke="var(--ink)"
          strokeOpacity="0.18"
        />
      ))}
    </svg>
  );
}
