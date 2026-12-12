import { useMemo } from 'react';
import {
  CycleInput,
  assessRegularity,
  backToRegular,
  buildContext,
  cycleAlerts,
  calendarDayInfo,
  dayInfo,
  predictPeriods,
} from '../lib/cycle';
import { ISODate, today as todayISO } from '../lib/dates';
import { Flow, derivePeriods, ovulationFromLH } from '../lib/periods';
import { useStore } from './store';

/** Everything cycle-related, derived from the logs. Recomputed only when logs or settings change. */
export function useCycle() {
  const logs = useStore((s) => s.logs);
  const settings = useStore((s) => s.settings);
  const t = todayISO();

  return useMemo(() => {
    const flow: Record<ISODate, Flow | undefined> = {};
    const lh: ISODate[] = [];
    const heavy: ISODate[] = [];
    for (const [d, l] of Object.entries(logs)) {
      flow[d] = l.flow;
      if (l.lh === 'positive') lh.push(d);
      if (l.flow === 'heavy') heavy.push(d);
    }
    const input: CycleInput = {
      periods: settings.male ? [] : derivePeriods(flow, t),
      today: t,
      mode: settings.mode,
      lastPillDate: settings.male ? undefined : settings.lastPillDate,
      birthYear: settings.birthYear,
      ovulationDates: ovulationFromLH(lh),
    };
    const ctx = buildContext(input);
    return {
      input,
      ctx,
      today: t,
      todayInfo: dayInfo(ctx, t),
      predictions: predictPeriods(input, 3),
      regularity: assessRegularity(input),
      backToRegular: backToRegular(input),
      alerts: settings.male ? [] : cycleAlerts(input, heavy),
      calendarInfo: (date: ISODate) => calendarDayInfo(ctx, date),
      info: (d: ISODate) => dayInfo(ctx, d),
    };
  }, [logs, settings.male, settings.mode, settings.lastPillDate, settings.birthYear, t]);
}
