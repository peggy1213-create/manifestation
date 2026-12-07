'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BottomSheet, Button } from '@/components/ui';
import { PracticeCard } from '@/components/practice-card';
import { deckFor } from '@/content/cards';
import { browserTimeZone, todayIn } from '@/core/today';
import type { DayDraw } from '@/core/draw';
import { browserStorage, createLocalStore, LOCAL_USER_ID } from '@/storage/local';
import type { CardDrawRecord } from '@/storage/types';
import type { Locale } from '@/i18n/routing';

/**
 * 今天的儀式 — the three-minute sheet. Today it holds one thing, the card:
 * the guided rehearsal and the footprint note join it as they are built.
 *
 * The day is the reader's own, read from their browser's zone: the pages are
 * prerendered once and served worldwide, so there is no server-side "today"
 * (CLAUDE.md, "Conventions").
 */
export function RitualSheet({ locale }: { locale: Locale }) {
  const t = useTranslations('practice');
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState<string | null>(null);
  const [draw, setDraw] = useState<DayDraw | null>(null);
  const [history, setHistory] = useState<readonly DayDraw[]>([]);

  const deck = deckFor(locale);

  // The zone and the stored draw are both browser-only, so they settle after
  // mount rather than at build time.
  useEffect(() => {
    const date = todayIn(browserTimeZone());
    setToday(date);

    const storage = browserStorage();
    if (!storage) return;
    const store = createLocalStore(storage);
    void (async () => {
      setHistory(await store.listCardDraws(LOCAL_USER_ID));
      setDraw(await store.getCardDraw(LOCAL_USER_ID, date));
    })();
  }, []);

  const save = useCallback((next: DayDraw) => {
    setDraw(next);
    const storage = browserStorage();
    if (!storage) return;
    const record: CardDrawRecord = { ...next, userId: LOCAL_USER_ID };
    void createLocalStore(storage).saveCardDraw(record);
  }, []);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {t('openSheet')}
      </Button>

      <BottomSheet open={open} onClose={() => setOpen(false)} title={t('sheetTitle')}>
        <p className="text-ink/70 mb-4 text-sm">{t('sheetLead')}</p>

        {deck && today ? (
          <PracticeCard
            deck={deck}
            today={today}
            draw={draw}
            history={history}
            seed={`${LOCAL_USER_ID}:${today}`}
            onSave={save}
          />
        ) : (
          // No deck in this locale yet: the English cards are their own content
          // file, not a translation of the zh-TW ones.
          <p className="text-ink/70">{deck ? t('loading') : t('noDeck')}</p>
        )}

        <p className="text-ink/60 mt-4 text-sm">{t('skipNote')}</p>
      </BottomSheet>
    </>
  );
}
