import { CYCLE_LENGTH_DAYS } from '@/core/cycle';

/**
 * 罐子 — one jar per 顯化, filling with the footprints behind you.
 *
 * It fills and never empties, and it carries no number on its face: it says
 * what has been done, not what is left (CLAUDE.md, "Kind tracking"). A
 * released 顯化 keeps whatever it collected, drawn in kraft rather than
 * terracotta so the shelf reads quietly.
 */
export function Jar({
  footprints,
  total = CYCLE_LENGTH_DAYS,
  label,
  quiet = false,
}: {
  footprints: number;
  total?: number;
  /** Read out instead of the drawing, e.g. "8 footprints in the jar". */
  label: string;
  quiet?: boolean;
}) {
  const share = total > 0 ? Math.min(1, Math.max(0, footprints / total)) : 0;
  const floor = 32;
  const ceiling = 13;
  const height = (floor - ceiling) * share;

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 28 36"
      className={`h-9 w-7 shrink-0 ${quiet ? 'text-kraft' : 'text-terracotta'}`}
    >
      <rect x="9" y="3" width="10" height="4" rx="1.5" className="fill-kraft/70" />
      <rect
        x="4"
        y="9"
        width="20"
        height="25"
        rx="5"
        fill="none"
        strokeWidth="1.5"
        className="stroke-kraft"
      />
      {height > 0 ? (
        <rect
          x="6"
          y={floor - height}
          width="16"
          height={height}
          rx="1"
          fill="currentColor"
          opacity="0.75"
        />
      ) : null}
    </svg>
  );
}
