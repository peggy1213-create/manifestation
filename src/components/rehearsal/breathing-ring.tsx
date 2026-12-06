import { BREATH_IN_SECONDS, BREATH_OUT_SECONDS, type Breath } from '@/core/rehearsal';

/**
 * The ring for 安頓: it widens over four seconds and settles back over six.
 *
 * Decoration with a job — the pace is the instruction — so the word 吸氣 /
 * 吐氣 is on the page as text and the ring is hidden from screen readers.
 * Asked for less movement, the ring holds still and only the word changes.
 */
export function BreathingRing({
  breath,
  label,
  reducedMotion,
}: {
  breath: Breath;
  label: string;
  reducedMotion: boolean;
}) {
  const scale = reducedMotion
    ? 1
    : breath.phase === 'in'
      ? 0.62 + 0.38 * breath.progress
      : 1 - 0.38 * breath.progress;

  const seconds = breath.phase === 'in' ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;

  return (
    <div className="relative mx-auto flex size-44 items-center justify-center">
      <span aria-hidden className="border-kraft/50 absolute inset-0 rounded-full border" />
      <span
        aria-hidden
        className="bg-terracotta/15 border-terracotta/50 absolute inset-0 rounded-full border-2"
        style={{
          transform: `scale(${scale})`,
          // Each tick is a short step towards the next; under
          // prefers-reduced-motion globals.css flattens this to nothing, and
          // the scale above stops moving anyway.
          transition: `transform ${reducedMotion ? 0 : 140}ms linear`,
        }}
      />
      <span className="relative text-lg font-bold">{label}</span>
      <span className="sr-only">{`${seconds}s`}</span>
    </div>
  );
}
