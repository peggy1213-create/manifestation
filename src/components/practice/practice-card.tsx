import type { Woop } from '@/core/woop';
import { formatIfThen } from '@/core/woop';
import { Highlight } from '@/components/ui';

/**
 * 練習卡 — the if-then line, big, with the obstacle it answers underneath.
 *
 * The plan comes first and the obstacle second, because that is the order the
 * evidence is in: naming the obstacle is what makes the plan worth anything
 * (Oettingen's mental contrasting), and the plan is the part that actually
 * fires on the day (Gollwitzer & Sheeran). The outcome is not on this card at
 * all — it has one tile on the 顯化板 and no more.
 */
export function PracticeCard({
  woop,
  planLabel,
  obstacleLabel,
  ifThen,
  className = '',
}: {
  woop: Woop;
  planLabel: string;
  obstacleLabel: string;
  /** The plan as one sentence. zh-TW builds 如果…就…; English needs its own
   * shape, so the caller passes it rather than the core guessing. */
  ifThen?: string;
  className?: string;
}) {
  return (
    <section
      className={`bg-paper-2 border-kraft/50 notebook-margin rounded-2xl border p-5 ps-6 ${className}`}
    >
      <h2 className="text-ink/70 text-sm font-bold">{planLabel}</h2>
      <p className="mt-2 text-xl leading-snug font-bold">
        <Highlight>{ifThen ?? formatIfThen(woop.plan)}</Highlight>
      </p>
      <p className="text-ink/70 mt-4 text-sm">
        <span className="font-bold">{obstacleLabel}</span> {woop.obstacle}
      </p>
    </section>
  );
}
