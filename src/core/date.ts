/** A calendar day in `YYYY-MM-DD` form. Plain strings keep the domain free of
 * timezone surprises: a 顯化 day is a day in Taiwan, not an instant in UTC. */
export type IsoDate = string;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export function isIsoDate(value: string): value is IsoDate {
  if (!ISO_DATE.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time)) return false;
  // Rejects 2026-02-30, which Date.parse would otherwise roll over.
  return new Date(time).toISOString().slice(0, 10) === value;
}

function toUtcTime(date: IsoDate): number {
  if (!isIsoDate(date)) throw new RangeError(`Not an ISO date: ${date}`);
  return Date.parse(`${date}T00:00:00Z`);
}

/** Whole days from `from` to `to`. Negative when `to` is earlier. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return (toUtcTime(to) - toUtcTime(from)) / MS_PER_DAY;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(toUtcTime(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * A calendar day as a Date pinned to UTC midnight, for Intl formatting.
 *
 * An IsoDate is already the day it is *where the reader is* — todayIn() made it
 * that way. Handing it to a formatter set to the reader's own zone would
 * convert it a second time, and 2026-12-06 in Auckland would come back as the
 * 5th. So a stored day is always formatted in UTC: no conversion, no drift.
 */
export function toUtcDate(date: IsoDate): Date {
  return new Date(toUtcTime(date));
}
