/**
 * Cycle engine: predictions, phases, regularity and health alerts.
 * Every constant and threshold here comes from docs/RESEARCH.md. Keep the
 * two in sync when either changes.
 */
import { ISODate, addDays, diffDays } from './dates';

export type Period = { start: ISODate; end?: ISODate };
export type CycleMode = 'natural' | 'postPill' | 'hormonal';

export type CycleInput = {
  periods: Period[];
  today: ISODate;
  mode: CycleMode;
  /** Date of the last hormonal pill taken (post-pill mode). */
  lastPillDate?: ISODate;
  birthYear?: number;
  /** Ovulation confirmed by LH test or temperature shift. */
  ovulationDates?: ISODate[];
};

/** Bull et al. 2019: mean cycle 29.3 d, mean luteal phase 12.4 d. */
export const DEFAULT_CYCLE_LENGTH = 29;
export const DEFAULT_LUTEAL_LENGTH = 12;
export const DEFAULT_PERIOD_LENGTH = 5;
/** FIGO 2018 normal frequency. */
export const FIGO_MIN = 24;
export const FIGO_MAX = 38;
/** Secondary amenorrhea: no period for 3 months. */
export const NO_PERIOD_ALERT_DAYS = 90;
/** Wilcox 1995: fertile window is the 6 days ending on ovulation day. Plus one day of margin. */
export const FERTILE_DAYS_BEFORE = 5;
export const FERTILE_DAYS_AFTER = 1;
/** How many recent cycles feed the prediction. */
const RECENT_CYCLES = 6;

export type Prediction = {
  earliest: ISODate;
  likely: ISODate;
  latest: ISODate;
  confidence: 'low' | 'medium' | 'high';
  basedOnOvulation: boolean;
};

export type Phase = 'period' | 'follicular' | 'fertile' | 'ovulation' | 'luteal' | 'none';

export type DayInfo = {
  phase: Phase;
  cycleDay?: number;
  /** True when the phase comes from a prediction, not logged data. */
  predicted: boolean;
};

export type Alert = {
  id: string;
  level: 'info' | 'warning';
  title: string;
  body: string;
};

// ---------- basics ----------

export function sortPeriods(periods: Period[]): Period[] {
  return [...periods].sort((a, b) => a.start.localeCompare(b.start));
}

export function cycleLengths(periods: Period[]): number[] {
  const p = sortPeriods(periods);
  const out: number[] = [];
  for (let i = 1; i < p.length; i++) out.push(diffDays(p[i - 1].start, p[i].start));
  return out;
}

export function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function sd(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/**
 * Periods that describe the natural cycle. After stopping the pill, bleeds
 * logged while still on it are withdrawal bleeds, not cycles, so they're ignored.
 */
export function naturalPeriods(input: CycleInput): Period[] {
  const p = sortPeriods(input.periods);
  if (input.mode === 'postPill' && input.lastPillDate) return p.filter((x) => x.start >= input.lastPillDate!);
  return p;
}

/** Cycle lengths used for prediction: recent and plausible (10–90 days). */
function usableLengths(periods: Period[]): number[] {
  return cycleLengths(periods)
    .filter((l) => l >= 10 && l <= 90)
    .slice(-RECENT_CYCLES);
}

export function averageCycleLength(periods: Period[]): number {
  const l = usableLengths(periods);
  return l.length ? Math.round(mean(l)) : DEFAULT_CYCLE_LENGTH;
}

export function averagePeriodLength(periods: Period[]): number {
  const lens = periods.filter((p) => p.end).map((p) => diffDays(p.start, p.end!) + 1);
  return lens.length ? Math.round(mean(lens.slice(-RECENT_CYCLES))) : DEFAULT_PERIOD_LENGTH;
}

/** Personal luteal length from cycles where ovulation was confirmed. */
export function averageLutealLength(periods: Period[], ovulationDates: ISODate[] = []): number {
  const p = sortPeriods(periods);
  const lens: number[] = [];
  for (const ov of ovulationDates) {
    const next = p.find((x) => x.start > ov);
    if (next) {
      const l = diffDays(ov, next.start);
      if (l >= 7 && l <= 17) lens.push(l);
    }
  }
  return lens.length ? Math.round(mean(lens)) : DEFAULT_LUTEAL_LENGTH;
}

function completedCyclesSince(periods: Period[], since?: ISODate): number {
  if (!since) return cycleLengths(periods).length;
  const after = periods.filter((p) => p.start >= since).length;
  return Math.max(0, after - 1);
}

// ---------- prediction ----------

/** Half-width of the prediction window in days. Wider when data is thin or variable. */
function uncertainty(input: CycleInput): number {
  const l = usableLengths(naturalPeriods(input));
  let u: number;
  if (l.length === 0) u = 5;
  else if (l.length === 1) u = 4;
  else u = clamp(Math.round(1.5 * sd(l)), 2, 7);
  if (l.length > 0 && l.length < 3) u = Math.max(u, 3);
  if (input.mode === 'postPill' && completedCyclesSince(input.periods, input.lastPillDate) < 3) {
    u = Math.max(u, 7);
  }
  return u;
}

function confidenceFor(u: number): Prediction['confidence'] {
  return u <= 2 ? 'high' : u <= 4 ? 'medium' : 'low';
}

/**
 * Predicts upcoming periods as ranges (Bull 2019: cycles vary, so a single
 * date would be falsely precise). Returns [] for hormonal mode or no data.
 */
export function predictPeriods(input: CycleInput, count = 3, rollForward = true): Prediction[] {
  if (input.mode === 'hormonal') return [];
  const p = naturalPeriods(input);
  const last = p[p.length - 1];
  if (!last) return [];

  const len = averageCycleLength(p);
  const u = uncertainty(input);
  const out: Prediction[] = [];

  // A confirmed ovulation in the current cycle gives the most accurate estimate.
  const ov = (input.ovulationDates ?? [])
    .filter((d) => d > addDays(last.start, 6))
    .sort()
    .pop();

  let likely: ISODate;
  let first: Prediction;
  if (ov) {
    likely = addDays(ov, averageLutealLength(p, input.ovulationDates));
    first = { earliest: addDays(likely, -2), likely, latest: addDays(likely, 2), confidence: 'high', basedOnOvulation: true };
  } else {
    likely = addDays(last.start, len);
    first = { earliest: addDays(likely, -u), likely, latest: addDays(likely, u), confidence: confidenceFor(u), basedOnOvulation: false };
  }

  // Already past the whole window: the period is late, so it's expected any day now.
  if (rollForward && first.latest < input.today) {
    likely = input.today;
    first = { earliest: input.today, likely, latest: addDays(input.today, u), confidence: 'low', basedOnOvulation: false };
  }
  out.push(first);

  for (let k = 1; k < count; k++) {
    likely = addDays(likely, len);
    const w = u + k; // uncertainty grows the further out we look
    out.push({ earliest: addDays(likely, -w), likely, latest: addDays(likely, w), confidence: confidenceFor(w), basedOnOvulation: false });
  }
  return out;
}

/** Days late relative to the latest edge of the predicted window, or 0. */
export function daysLate(input: CycleInput): number {
  if (input.mode === 'hormonal') return 0;
  const p = naturalPeriods(input);
  const last = p[p.length - 1];
  if (!last) return 0;
  const u = uncertainty(input);
  const latest = addDays(last.start, averageCycleLength(p) + u);
  return Math.max(0, diffDays(latest, input.today));
}

// ---------- phases ----------

/** Precomputed context so that phase lookups for a whole month are cheap. */
export type CycleContext = {
  input: CycleInput;
  originalWindow?: { start: ISODate; end: ISODate };
  starts: { date: ISODate; predicted: boolean; end: ISODate }[];
  cycleLength: number;
  lutealLength: number;
};

export function buildContext(input: CycleInput): CycleContext {
  const p = sortPeriods(input.periods);
  const original = predictPeriods(input, 1, false)[0];
  const periodLen = averagePeriodLength(p);
  const starts = p.map((x) => ({
    date: x.start,
    predicted: false,
    end: x.end ?? addDays(x.start, periodLen - 1),
  }));
  for (const pr of predictPeriods(input, 6)) {
    starts.push({ date: pr.likely, predicted: true, end: addDays(pr.likely, periodLen - 1) });
  }
  return {
    input,
    originalWindow: original && { start: original.likely, end: addDays(original.likely, periodLen - 1) },
    starts,
    cycleLength: averageCycleLength(naturalPeriods(input)),
    lutealLength: averageLutealLength(naturalPeriods(input), input.ovulationDates),
  };
}

export function calendarDayInfo(ctx: CycleContext, date: ISODate): DayInfo {
  const info = dayInfo(ctx, date);
  const window = ctx.originalWindow;
  if (!window || date < window.start || date > window.end || info.phase === 'period') return info;
  return { phase: 'period', predicted: true };
}

export function dayInfo(ctx: CycleContext, date: ISODate): DayInfo {
  const { starts, input } = ctx;
  let idx = -1;
  // A predicted period only counts for future days. Until it actually starts,
  // today stays in the current cycle (so a late period shows as day 35, not day 1).
  for (let i = 0; i < starts.length; i++) if (starts[i].date <= date && (!starts[i].predicted || date > input.today)) idx = i;
  if (idx === -1) return { phase: 'none', predicted: false };

  const cur = starts[idx];
  const inBleed = date <= cur.end;
  if (input.mode === 'hormonal') {
    return { phase: inBleed && !cur.predicted ? 'period' : 'none', predicted: false };
  }

  const cycleDay = diffDays(cur.date, date) + 1;
  // Days after today are never "logged", even inside the current period.
  if (inBleed) return { phase: 'period', cycleDay, predicted: cur.predicted || date > input.today };

  const next = starts[idx + 1];
  // Past the last known start with no prediction left: don't guess.
  if (!next && cycleDay > ctx.cycleLength + 7) return { phase: 'none', cycleDay, predicted: true };
  const nextStart = next?.date ?? addDays(cur.date, ctx.cycleLength);

  const confirmed = (input.ovulationDates ?? []).find((d) => d > cur.date && d < nextStart);
  const ov = confirmed ?? addDays(nextStart, -ctx.lutealLength);
  const predicted = cur.predicted || !confirmed;

  if (date === ov) return { phase: 'ovulation', cycleDay, predicted };
  if (date >= addDays(ov, -FERTILE_DAYS_BEFORE) && date <= addDays(ov, FERTILE_DAYS_AFTER)) {
    return { phase: 'fertile', cycleDay, predicted };
  }
  return { phase: date < ov ? 'follicular' : 'luteal', cycleDay, predicted };
}

// ---------- regularity (FIGO 2018) ----------

export type Regularity = {
  status: 'notEnoughData' | 'regular' | 'irregular';
  cycles: number;
  average?: number;
  shortest?: number;
  longest?: number;
  spread?: number;
  /** Allowed spread between shortest and longest cycle. */
  limit: number;
  frequency?: 'normal' | 'frequent' | 'infrequent';
};

export function regularityLimit(birthYear: number | undefined, today: ISODate): number {
  if (!birthYear) return 9; // lenient default until age is known
  const age = Number(today.slice(0, 4)) - birthYear;
  return age >= 26 && age <= 41 ? 7 : 9;
}

export function assessRegularity(input: CycleInput): Regularity {
  const yearAgo = addDays(input.today, -365);
  const since = input.mode === 'postPill' && input.lastPillDate && input.lastPillDate > yearAgo ? input.lastPillDate : yearAgo;
  const recent = sortPeriods(input.periods).filter((p) => p.start >= since);
  const lens = cycleLengths(recent);
  const limit = regularityLimit(input.birthYear, input.today);
  if (lens.length < 3) return { status: 'notEnoughData', cycles: lens.length, limit };

  const shortest = Math.min(...lens);
  const longest = Math.max(...lens);
  const average = Math.round(mean(lens));
  const spread = longest - shortest;
  return {
    status: spread <= limit ? 'regular' : 'irregular',
    cycles: lens.length,
    average,
    shortest,
    longest,
    spread,
    limit,
    frequency: average < FIGO_MIN ? 'frequent' : average > FIGO_MAX ? 'infrequent' : 'normal',
  };
}

// ---------- back to regular (after the pill) ----------

export type BackToRegular = {
  stage: 'waitingFirst' | 'settling' | 'watch' | 'regular' | 'checkup';
  cyclesSincePill: number;
  daysSincePill: number;
  title: string;
  body: string;
};

export function backToRegular(input: CycleInput): BackToRegular | null {
  if (input.mode !== 'postPill' || !input.lastPillDate) return null;
  const pill = input.lastPillDate;
  const daysSincePill = diffDays(pill, input.today);
  const after = sortPeriods(input.periods).filter((p) => p.start >= pill);
  const cyclesSincePill = Math.max(0, after.length - 1);
  const reg = assessRegularity(input);
  const alerts = cycleAlerts(input);
  const base = { cyclesSincePill, daysSincePill };

  if (after.length === 0) {
    if (daysSincePill >= NO_PERIOD_ALERT_DAYS) {
      return { ...base, stage: 'checkup', title: 'Time for a check-up', body: 'No period for 3 months since stopping the pill. Take a pregnancy test first, then see your gynecologist.' };
    }
    return { ...base, stage: 'waitingFirst', title: 'Waiting for your first period', body: 'A bleed often comes within a few days to weeks after the last pill. Your body is adjusting, and that is normal. Remember that you can get pregnant in your very first cycle.' };
  }
  if (alerts.some((a) => a.level === 'warning')) {
    return { ...base, stage: 'checkup', title: 'Worth a check-up', body: 'Your cycles show a pattern worth discussing with your gynecologist. See the alerts below.' };
  }
  if (cyclesSincePill < 3) {
    return { ...base, stage: 'settling', title: `Settling in · cycle ${cyclesSincePill + 1}`, body: 'The first cycles after the pill are often irregular. We will check your regularity once 3 cycles are complete.' };
  }
  if (reg.status === 'regular') {
    return { ...base, stage: 'regular', title: 'Your cycle looks regular again', body: `Your last ${reg.cycles} cycles were ${reg.shortest}–${reg.longest} days long. That is within the normal range.` };
  }
  if (cyclesSincePill >= 6) {
    return { ...base, stage: 'checkup', title: 'Still irregular after 6 cycles', body: `Your cycles varied by ${reg.spread} days (normal is up to ${reg.limit}). Consider talking to your gynecologist.` };
  }
  return { ...base, stage: 'watch', title: 'Not quite regular yet', body: `Your cycles varied by ${reg.spread} days (normal is up to ${reg.limit}). This often settles. We will keep watching.` };
}

// ---------- alerts ----------

export function cycleAlerts(input: CycleInput, heavyFlowDays: ISODate[] = []): Alert[] {
  if (input.mode === 'hormonal') return [];
  const alerts: Alert[] = [];
  const p = naturalPeriods(input);
  const last = p[p.length - 1];

  // No period for 3 months.
  const ref = last?.start ?? (input.mode === 'postPill' ? input.lastPillDate : undefined);
  if (ref && diffDays(ref, input.today) >= NO_PERIOD_ALERT_DAYS) {
    alerts.push({
      id: 'noPeriod90',
      level: 'warning',
      title: 'No period for 3 months',
      body: 'Take a pregnancy test if you could be pregnant, and see your gynecologist.',
    });
  } else if (last) {
    const late = daysLate(input);
    if (late >= 1) {
      alerts.push({
        id: 'late',
        level: 'info',
        title: `Period ${late} day${late > 1 ? 's' : ''} later than expected`,
        body: 'Stress, illness, travel and coming off the pill can shift your cycle. If you could be pregnant, take a test.',
      });
    }
  }

  // Cycles repeatedly outside 24–38 days.
  const recent = cycleLengths(p).slice(-3);
  const out = recent.filter((l) => l < FIGO_MIN || l > FIGO_MAX);
  if (recent.length >= 2 && out.length >= 2) {
    alerts.push({
      id: 'outOfRange',
      level: 'warning',
      title: 'Cycles outside the normal range',
      body: `${out.length} of your last ${recent.length} cycles were shorter than ${FIGO_MIN} or longer than ${FIGO_MAX} days. Worth discussing with your gynecologist.`,
    });
  }

  // Heavy flow in 2 or more of the last 3 periods.
  const lastThree = p.slice(-3);
  const heavyPeriods = lastThree.filter((per) => {
    const end = per.end ?? addDays(per.start, DEFAULT_PERIOD_LENGTH + 2);
    return heavyFlowDays.some((d) => d >= per.start && d <= end);
  }).length;
  if (heavyPeriods >= 2) {
    alerts.push({
      id: 'heavyFlow',
      level: 'warning',
      title: 'Repeated heavy bleeding',
      body: 'Heavy periods can lower your iron. Ask your doctor about a ferritin (iron) blood test.',
    });
  }
  return alerts;
}
