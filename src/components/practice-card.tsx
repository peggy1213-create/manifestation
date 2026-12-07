'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button, buttonClasses } from '@/components/ui';
import { useReducedMotion } from '@/components/use-reduced-motion';
import {
  canRedraw,
  currentCardId,
  drawForDay,
  markDone,
  redrawForDay,
  type DayDraw,
} from '@/core/draw';
import { cardById, destinationFor, groupTitle, type Deck } from '@/content/cards';
import type { CardAction } from '@/content/cards';
import type { IsoDate } from '@/core/date';

/**
 * The button's words, per action. A lookup rather than a built-up key, so a
 * missing one is a type error here instead of a blank button at runtime.
 */
function actionLabel(action: CardAction, t: (key: string) => string): string {
  const keys: Record<CardAction, string> = {
    'edit-if-then': 'actionEditIfThen',
    'open-board': 'actionOpenBoard',
    'start-rehearsal': 'actionStartRehearsal',
    'write-today': 'actionWriteToday',
    'open-jars': 'actionOpenJars',
  };
  return t(keys[action]);
}

/**
 * 今天抽一張 — a card lying face down in the ritual sheet.
 *
 * It starts face down because the turning over is the ritual: one card a day,
 * one redraw, and then the day keeps what it has. The rules themselves live in
 * src/core/draw.ts, so this component only shows and records.
 *
 * Skipping records nothing: closing the sheet without tapping 我做完了 leaves
 * the day with its card and no marble, which is not a miss.
 */
export function PracticeCard({
  deck,
  today,
  draw,
  onSave,
  seed,
  history = [],
}: {
  deck: Deck;
  today: IsoDate;
  /** The day's draw as it was stored, or null when the day is untouched. */
  draw: DayDraw | null;
  onSave: (draw: DayDraw) => void;
  seed: string;
  history?: readonly DayDraw[];
}) {
  const t = useTranslations('practice');
  const reducedMotion = useReducedMotion();
  const [day, setDay] = useState<DayDraw | null>(draw);
  const [faceUp, setFaceUp] = useState(draw !== null);
  const [marble, setMarble] = useState(draw?.doneCardId != null);
  const face = useRef<HTMLDivElement>(null);
  // PracticeCard already carries the id and group the draw needs.
  const drawable = deck.cards;

  const commit = useCallback(
    (next: DayDraw | null) => {
      if (!next) return;
      setDay(next);
      onSave(next);
    },
    [onSave],
  );

  // Moving focus onto the card that has just turned over keeps a keyboard and
  // a screen reader with the content rather than back at the gone button.
  useEffect(() => {
    if (faceUp && day) face.current?.focus();
  }, [faceUp, day]);

  const flip = () => {
    commit(drawForDay(drawable, today, day, history, seed));
    setFaceUp(true);
  };

  const again = () => {
    if (!day) return;
    commit(redrawForDay(drawable, day, history, seed));
  };

  const done = () => {
    const id = currentCardId(day);
    if (!day || !id) return;
    commit(markDone(day, id));
    setMarble(true);
  };

  if (!faceUp || !day) {
    return (
      <button
        type="button"
        onClick={flip}
        className="bg-paper-2 border-kraft/60 hover:border-kraft focus-visible:outline-terracotta-strong flex min-h-44 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <span aria-hidden className="text-terracotta text-3xl leading-none">
          ✳
        </span>
        <span className="text-lg font-bold">{t('drawToday')}</span>
        <span className="text-ink/70 text-sm">{t('drawHint')}</span>
      </button>
    );
  }

  const card = cardById(currentCardId(day) ?? '', deck);
  if (!card) return <p className="text-ink/70">{t('noCard')}</p>;

  const isDone = day.doneCardId !== null;
  const destination = destinationFor(card);

  return (
    <div
      ref={face}
      tabIndex={-1}
      data-card-id={card.id}
      className={`bg-paper-2 border-kraft/50 notebook-margin rounded-2xl border p-5 ps-6 focus-visible:outline-none ${
        reducedMotion ? '' : 'card-flip-in'
      }`}
    >
      <p className="text-ink/70 text-sm font-bold tracking-wide">{groupTitle(card, deck)}</p>
      <h3 className="text-terracotta mt-1 text-2xl leading-snug font-bold">{card.title}</h3>

      <p className="mt-4 leading-relaxed">{card.do}</p>

      <p className="border-kraft/50 text-ink/80 mt-4 border-t pt-4 text-sm leading-relaxed">
        <span className="text-ink font-bold">{t('whyLabel')}</span> {card.why}
      </p>
      {/* The study, so the line above can be checked rather than believed. It
          is set quietly: the card is what someone came for, and a citation in
          full underline outshouts it. */}
      <p className="text-ink/60 mt-2 text-xs leading-relaxed">
        {card.verified ? null : (
          <span className="border-kraft/60 text-ink/70 me-2 rounded border px-1.5 py-0.5">
            {t('unverified')}
          </span>
        )}
        <a
          href={card.link}
          target="_blank"
          rel="noreferrer"
          className="decoration-kraft underline-offset-2 hover:underline"
        >
          {card.source}
        </a>
      </p>

      <div className="mt-6 flex flex-col gap-2">
        {/* A card points somewhere, but it only grows a button once that part
            of the app exists: the target is in the content file either way. */}
        {destination && card.action ? (
          <a href={destination} className={buttonClasses('primary', 'w-full')}>
            {actionLabel(card.action, t)}
          </a>
        ) : null}

        {isDone ? (
          <p className="text-ink/80 flex items-center gap-2 text-sm" role="status">
            <span
              aria-hidden
              className={`bg-honey border-ink/20 inline-block size-4 shrink-0 rounded-full border ${
                marble && !reducedMotion ? 'marble-drop' : ''
              }`}
            />
            {t('doneNote')}
          </p>
        ) : (
          <Button block onClick={done}>
            {t('done')}
          </Button>
        )}

        {canRedraw(day) ? (
          <Button variant="secondary" block onClick={again}>
            {t('redraw')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
