import { isIsoDate, type IsoDate } from './date';

/**
 * The calendar day it is *for this person*, which is the only day that should
 * decide where a footprint lands. The app is prerendered once and served
 * worldwide, so there is no server-side "today" to rely on: a visitor in São
 * Paulo recording at 21:00 must not have it counted as tomorrow because the
 * build machine was in Taipei.
 */
export function todayIn(timeZone: string, now: Date = new Date()): IsoDate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const get = (type: 'year' | 'month' | 'day') =>
    parts.find((part) => part.type === type)?.value ?? '';

  const date = `${get('year')}-${get('month')}-${get('day')}`;
  if (!isIsoDate(date)) throw new RangeError(`Could not read a date for zone: ${timeZone}`);
  return date;
}

/** The viewer's own zone, or UTC where the browser will not say. */
export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
