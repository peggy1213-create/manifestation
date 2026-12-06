/**
 * The jar for one 顯化, with its amber marbles.
 *
 * Marbles are honey, which is the one colour in the design that does not
 * invert, so the jar reads the same in light and dark. The newest marble drops
 * in; under prefers-reduced-motion globals.css flattens that to an appearance.
 */
const PER_ROW = 5;
const SHOWN_MAX = 30;

export function MarbleJar({
  count,
  label,
  dropLast = false,
}: {
  count: number;
  label: string;
  /** Animate the last marble in — true only just after it was earned. */
  dropLast?: boolean;
}) {
  const shown = Math.min(count, SHOWN_MAX);
  const rows = Math.ceil(shown / PER_ROW);

  return (
    <div role="img" aria-label={label} className="mx-auto w-40">
      <svg viewBox="0 0 100 120" className="w-full" aria-hidden focusable="false">
        {/* Neck and body, drawn in kraft so the glass stays furniture. */}
        <path
          d="M34 8 h32 v10 q0 4 4 6 q14 8 14 24 v58 q0 10 -10 10 h-48 q-10 0 -10 -10 v-58 q0 -16 14 -24 q4 -2 4 -6 z"
          fill="var(--paper-2)"
          stroke="var(--kraft)"
          strokeWidth="2"
        />
        {Array.from({ length: shown }, (_, index) => {
          const row = Math.floor(index / PER_ROW);
          const inRow = index % PER_ROW;
          const countInRow = Math.min(PER_ROW, shown - row * PER_ROW);
          const span = countInRow * 14;
          const x = 50 - span / 2 + 7 + inRow * 14;
          const y = 100 - row * 13;
          const newest = index === shown - 1;

          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="6"
              fill="var(--honey)"
              stroke="var(--kraft)"
              strokeWidth="1"
              className={dropLast && newest ? 'marble-drop' : undefined}
            />
          );
        })}
        {rows > 0 && count > shown ? (
          <text
            x="50"
            y={96 - rows * 13}
            textAnchor="middle"
            fontSize="11"
            fill="var(--ink)"
            fontWeight="700"
          >
            {`+${count - shown}`}
          </text>
        ) : null}
      </svg>
    </div>
  );
}
