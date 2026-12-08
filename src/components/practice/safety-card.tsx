'use client';

import { useTranslations } from 'next-intl';
import { helplinesFor } from '@/core/safety';

/**
 * The card someone sees when what they wrote reads as being about self-harm.
 *
 * Calm, small, and dismissible. It does not say what it noticed, does not ask
 * anything, and does not get in the way of saving what they were writing: this
 * is self-help, not therapy, and the only useful thing an app can do here is
 * put a number that someone answers within reach.
 *
 * Nothing about it is recorded. No count, no flag on the record, nothing sent —
 * the check runs in the browser and its only effect is this card.
 */
export function SafetyCard({ locale, onDismiss }: { locale: string; onDismiss?: () => void }) {
  const t = useTranslations('safety');
  const lines = helplinesFor(locale);

  return (
    <aside
      // Polite, not assertive: it should arrive beside what someone is writing,
      // not interrupt them mid-sentence.
      aria-live="polite"
      className="border-kraft/60 bg-paper-2 rounded-2xl border p-5"
    >
      {/* Links in here are ink, not the accent: this card is paper-2, where
          terracotta-strong text does not reach AA. */}
      <h2 className="font-bold">{t('title')}</h2>
      <p className="text-ink/80 mt-2 text-sm">{t('body')}</p>

      <ul className="mt-3 flex flex-col gap-2">
        {lines.map((line) => (
          <li key={line.name} className="text-sm">
            {line.phone ? (
              <a
                href={`tel:${line.phone}`}
                className="text-ink inline-flex min-h-11 items-center font-bold underline"
              >
                {line.name} {line.phone}
              </a>
            ) : (
              <a
                href={line.href}
                target="_blank"
                rel="noreferrer noopener"
                className="text-ink inline-flex min-h-11 items-center font-bold underline"
              >
                {line.name}
              </a>
            )}
            {line.roundTheClock ? (
              <span className="text-ink/70 ms-2">{t('roundTheClock')}</span>
            ) : null}
          </li>
        ))}
      </ul>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="text-ink/70 hover:text-ink mt-2 inline-flex min-h-11 cursor-pointer items-center text-sm underline"
        >
          {t('dismiss')}
        </button>
      ) : null}
    </aside>
  );
}
