import type { CycleDay } from '@/core/cycle';
import type { MarbleKind } from '@/core/jar';
import { marbleColour } from './jar';

/**
 * 66 天的路 — one dot a day, as footprints behind you.
 *
 * A day with nothing on it is plain and grey, the same grey as every other
 * quiet day. There is no red, no gap marked as broken, no "days left": the
 * grid is a record of what happened, and nothing on it is a warning
 * (CLAUDE.md, "Kind tracking").
 *
 * The whole grid is one image to a screen reader, labelled with the two numbers
 * that matter. Sixty-six separately announced dots is not a path, it is a wall.
 */
export function FootprintPath({
  cycle,
  label,
  className = '',
}: {
  cycle: readonly CycleDay[];
  label: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      // 22 across, so the 66 days are three rows of small dots rather than six
      // rows of large ones. A wall of circles is a scoreboard; a strip of
      // small marks is a path.
      className={`grid grid-cols-[repeat(22,minmax(0,1fr))] gap-1 ${className}`}
    >
      {cycle.map((day) => (
        <span key={day.date} aria-hidden className={`aspect-square rounded-full ${dot(day)}`} />
      ))}
    </div>
  );
}

function dot(day: CycleDay): string {
  switch (day.status) {
    case 'recorded':
      return 'bg-terracotta';
    case 'today':
      return 'border-terracotta-strong border-2 bg-transparent';
    case 'missed':
      // Neutral, and the same for every quiet day.
      return 'bg-ink/15';
    default:
      return 'bg-ink/5';
  }
}

/** What the three marble colours mean. Shown once beside a jar, never twice. */
export function MarbleLegend({ labels }: { labels: Record<MarbleKind, string> }) {
  return (
    <ul className="text-ink/80 flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {(Object.keys(labels) as MarbleKind[]).map((kind) => (
        <li key={kind} className="flex items-center gap-2">
          <span
            aria-hidden
            className="border-ink/20 size-3 rounded-full border"
            style={{ backgroundColor: marbleColour[kind] }}
          />
          {labels[kind]}
        </li>
      ))}
    </ul>
  );
}
