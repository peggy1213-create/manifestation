import { useTranslations } from 'next-intl';
import { marbleKinds, marbleOpacity } from '@/core/marbles';

const swatch: Record<string, string> = {
  promise: 'var(--marble-promise)',
  practice: 'var(--marble-practice)',
  rehearsal: 'var(--marble-rehearsal)',
};

/**
 * Which colour is which. Colour is never the only carrier: each marble's own
 * label says its kind in words, and this is the reading for everyone else.
 */
export function Legend() {
  const t = useTranslations('jar');

  return (
    <ul className="text-ink/80 flex flex-wrap gap-x-4 gap-y-2 text-sm">
      {marbleKinds.map((kind) => (
        <li key={kind} className="flex items-center gap-2">
          <span
            aria-hidden
            className="border-marble-edge/55 size-3.5 shrink-0 rounded-full border"
            style={{
              background: swatch[kind],
              opacity: marbleOpacity[kind],
            }}
          />
          {t(`legend.${kind}`)}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span
          aria-hidden
          className="border-marble-edge/55 bg-jar-glass relative size-3.5 shrink-0 rounded-full border"
        >
          <span className="border-marble-edge/70 absolute right-0.5 bottom-0.5 size-1.5 rounded-full border bg-white" />
        </span>
        {t('legend.note')}
      </li>
    </ul>
  );
}
