/**
 * Data for the cycle ring on the Today screen: one segment per day of the
 * current cycle, from day 1 to the day before the next expected period.
 */
import type { DayInfo, Phase, Prediction } from './cycle';
import { ISODate, addDays, diffDays } from './dates';

export type RingDay = { day: number; date: ISODate; phase: Phase; past: boolean; isToday: boolean };

export type RingModel = {
  start: ISODate;
  /** Number of days on the ring (expected cycle length, or longer if late). */
  total: number;
  today: number;
  days: RingDay[];
  /** Days until the next period is likely to start (0 or less = any day now). */
  daysToNext?: number;
};

export function ringModel(args: {
  today: ISODate;
  todayInfo: DayInfo;
  info: (d: ISODate) => DayInfo;
  next?: Pick<Prediction, 'likely'>;
  cycleLength: number;
  showFertile: boolean;
  /** The real current date when \`today\` is another day you are looking at (solid = already happened). */
  now?: ISODate;
}): RingModel | null {
  const { today, todayInfo, info, next, cycleLength, showFertile } = args;
  const now = args.now ?? today;
  if (!todayInfo.cycleDay) return null;
  const start = addDays(today, -(todayInfo.cycleDay - 1));
  // The ring ends the day before the next likely period. If the period is late, it grows to include today.
  const untilNext = next ? diffDays(start, next.likely) : cycleLength;
  const total = Math.max(untilNext > 0 ? untilNext : cycleLength, todayInfo.cycleDay);

  const days: RingDay[] = Array.from({ length: total }, (_, i) => {
    const date = addDays(start, i);
    let phase = info(date).phase;
    // Without fertility tracking, show the fertile days as the phase around them.
    if (!showFertile && (phase === 'fertile' || phase === 'ovulation')) phase = date <= today && i < total / 2 ? 'follicular' : 'luteal';
    if (phase === 'none') phase = 'luteal';
    return { day: i + 1, date, phase, past: date < now, isToday: date === today };
  });
  return { start, total, today: todayInfo.cycleDay, days, daysToNext: next ? diffDays(today, next.likely) : undefined };
}
