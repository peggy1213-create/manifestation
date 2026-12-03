'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { browserTimeZone, todayIn } from '@/core/today';
import type { IsoDate } from '@/core/date';

/**
 * The viewer's own timezone, resolved in their browser.
 *
 * Pages are prerendered once and served worldwide, so the build cannot know
 * where anyone is. The first render therefore uses UTC — matching the
 * prerendered HTML, so hydration stays clean — and the real zone takes over
 * immediately after mount.
 */
const SERVER_FALLBACK = 'UTC';

const TimeZoneContext = createContext<string>(SERVER_FALLBACK);

export function useViewerTimeZone(): string {
  return useContext(TimeZoneContext);
}

/** The calendar day it is where the viewer is. Re-read it; do not cache it. */
export function useToday(): IsoDate {
  return todayIn(useViewerTimeZone());
}

export function ViewerTimeZone({
  locale,
  children,
}: {
  // A client component cannot infer the locale from the server provider, so
  // the layout passes it down.
  locale: string;
  children: React.ReactNode;
}) {
  const [timeZone, setTimeZone] = useState(SERVER_FALLBACK);

  useEffect(() => {
    setTimeZone(browserTimeZone());
  }, []);

  useEffect(() => {
    document.body.dataset.timeZone = timeZone;
  }, [timeZone]);

  // Nested inside the provider in the layout, so it inherits locale and
  // messages and overrides only the zone every formatted date is read in.
  return (
    <NextIntlClientProvider locale={locale} timeZone={timeZone}>
      <TimeZoneContext.Provider value={timeZone}>{children}</TimeZoneContext.Provider>
    </NextIntlClientProvider>
  );
}
