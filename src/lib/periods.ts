/**
 * Periods are derived from the daily flow log, so the user only ever taps
 * "flow" on a day. There's no separate start/end bookkeeping to keep in sync.
 */
import type { Period } from './cycle';
import { ISODate, addDays, diffDays } from './dates';

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy';

/** Flow days at most this many days apart belong to the same period. */
const MAX_GAP = 2;

export function derivePeriods(flowByDate: Record<ISODate, Flow | undefined>, today: ISODate): Period[] {
  const days = Object.keys(flowByDate)
    .filter((d) => flowByDate[d])
    .sort();
  const periods: Period[] = [];
  let cur: { start: ISODate; last: ISODate; real: number } | null = null;

  const close = () => {
    if (!cur || cur.real === 0) return; // spotting alone isn't a period
    const ongoing = diffDays(cur.last, today) <= 1;
    const singleDay = cur.start === cur.last;
    periods.push({ start: cur.start, end: ongoing || singleDay ? undefined : cur.last });
  };

  for (const d of days) {
    const isReal = flowByDate[d] !== 'spotting';
    if (cur && diffDays(cur.last, d) <= MAX_GAP) {
      cur.last = d;
      if (isReal) cur.real++;
      continue;
    }
    close();
    // Spotting before a period doesn't move its start; only real flow starts one.
    cur = isReal ? { start: d, last: d, real: 1 } : null;
  }
  close();
  return periods;
}

/** LH surge precedes ovulation by about a day. Use the first positive of each run. */
export function ovulationFromLH(lhPositive: ISODate[]): ISODate[] {
  const sorted = [...lhPositive].sort();
  const out: ISODate[] = [];
  let prev: ISODate | undefined;
  for (const d of sorted) {
    if (!prev || diffDays(prev, d) > 3) out.push(addDays(d, 1));
    prev = d;
  }
  return out;
}
