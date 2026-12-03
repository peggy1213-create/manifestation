import { addDays, daysBetween, type IsoDate } from './date';

/** A 顯化 runs for 66 days — the median time a new habit took to feel automatic
 * in Lally et al. (2010). It is a path length, never a deadline. */
export const CYCLE_LENGTH_DAYS = 66;

/** How one day on the path stands. `missed` is neutral: no streak shaming, no
 * countdown, no guilt copy (CLAUDE.md, "Kind tracking"). */
export type DayStatus = 'recorded' | 'missed' | 'today' | 'upcoming';

export interface CycleDay {
  /** 1-based day on the path. */
  day: number;
  date: IsoDate;
  status: DayStatus;
}

/** 1-based day of the path that `on` falls on, or null when `on` is outside it. */
export function dayOfCycle(startDate: IsoDate, on: IsoDate): number | null {
  const elapsed = daysBetween(startDate, on);
  if (elapsed < 0 || elapsed >= CYCLE_LENGTH_DAYS) return null;
  return elapsed + 1;
}

export function cycleEndDate(startDate: IsoDate): IsoDate {
  return addDays(startDate, CYCLE_LENGTH_DAYS - 1);
}

/**
 * The whole 66-day path, for the 顯化板 footprint grid.
 *
 * `recordedDates` are the days the person wrote down a footprint; order and
 * duplicates do not matter, and dates outside the path are ignored.
 */
export function buildCycle(
  startDate: IsoDate,
  today: IsoDate,
  recordedDates: readonly IsoDate[] = [],
): CycleDay[] {
  const recorded = new Set(recordedDates);
  const todayIndex = daysBetween(startDate, today);

  return Array.from({ length: CYCLE_LENGTH_DAYS }, (_, index): CycleDay => {
    const date = addDays(startDate, index);
    return { day: index + 1, date, status: statusFor(index, todayIndex, recorded.has(date)) };
  });
}

function statusFor(index: number, todayIndex: number, isRecorded: boolean): DayStatus {
  if (isRecorded) return 'recorded';
  if (index === todayIndex) return 'today';
  if (index < todayIndex) return 'missed';
  return 'upcoming';
}

/** Days recorded out of 66 — footprints behind you, not a percentage to chase. */
export function footprintCount(cycle: readonly CycleDay[]): number {
  return cycle.filter((day) => day.status === 'recorded').length;
}
