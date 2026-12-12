import { derivePeriods } from './periods';
import { addDays, startOfWeek, today } from './dates';
import { durations, type SleepSession } from './sleep';
import type { CalEvent, DayLog, Meal, Workout } from '../state/store';
import type { Reminder } from './reminders';

export type Diary = Map<string, Map<string, number>>;
type Records = {
  settings?: { mode: string };
  logs: Record<string, DayLog>;
  sessions: SleepSession[];
  workouts: Workout[];
  meals: Meal[];
  events: CalEvent[];
  reminders: Reminder[];
};
export function observations(data: Records): Diary {
  const days: Diary = new Map();
  function put(date: string, key: string, value?: number, sum = false) {
    if (value === undefined || !Number.isFinite(value)) return;
    const row = days.get(date) ?? new Map<string, number>();
    row.set(key, value + (sum ? (row.get(key) ?? 0) : 0));
    days.set(date, row);
  }
  for (const [date, l] of Object.entries(data.logs)) {
    put(date, 'Energy', l.energy);
    put(date, 'Pain', l.pain);
    put(date, 'Water', l.water);
    put(
      date,
      'Bleeding',
      l.flow ? ['spotting', 'light', 'medium', 'heavy'].indexOf(l.flow) + 1 : l.noBleeding ? 0 : undefined,
    );
    if (l.restDay) put(date, 'Workout minutes', 0);
    if (l.pillTaken !== undefined) put(date, 'Pill taken', Number(l.pillTaken));
  }
  // Compare named choices only on dates when that category was recorded.
  for (const [field, prefix] of [
    ['mood', 'Mood'],
    ['symptoms', 'Symptom'],
    ['supplementsTaken', 'Supplement'],
  ] as const) {
    const names = new Set(Object.values(data.logs).flatMap((l) => l[field] ?? []));
    for (const [date, l] of Object.entries(data.logs)) {
      if (!l[field]?.length && !(field === 'symptoms' && l.symptomFree)) continue;
      for (const name of names) put(date, prefix + ' · ' + name, Number(l[field]?.includes(name) ?? false));
    }
  }
  // Only use recorded cycles bounded by two observed starts in natural mode.
  if (data.settings?.mode === 'natural') {
    const periods = derivePeriods(Object.fromEntries(Object.entries(data.logs).map(([d, l]) => [d, l.flow])), today());
    for (let i = 1; i < periods.length; i++) {
      const first = periods[i - 1].start,
        next = periods[i].start;
      for (const date of days.keys())
        if (date >= first && date < next) put(date, 'Week before recorded period', Number(date >= addDays(next, -7)));
    }
  }
  const nightly = new Map<string, SleepSession[]>();
  for (const s of data.sessions) if (!s.pending) nightly.set(s.date, [...(nightly.get(s.date) ?? []), s]);
  for (const [date, sessions] of nightly) {
    const minutes = sessions.map((s) => durations(s).sleep);
    if (minutes.every((n) => n !== undefined))
      put(date, 'Sleep duration', minutes.reduce<number>((a, n) => a + (n ?? 0), 0) / 60);
    for (const [key, label] of [
      ['quality', 'Sleep quality'],
      ['energy', 'Morning energy'],
    ] as const) {
      const values = sessions.flatMap((s) => (s[key] === undefined ? [] : [s[key]!]));
      if (values.length) put(date, label, values.reduce((a, b) => a + b) / values.length);
    }
  }
  for (const w of data.workouts.filter((w) => w.done)) {
    put(w.date, 'Workout minutes', w.minutes, true);
    put(w.date, 'Workout · ' + w.type, w.minutes, true);
    put(w.date, 'Intensity · ' + w.intensity, w.minutes, true);
    put(w.date, 'Distance (km)', w.distanceKm, true);
  }
  for (const m of data.meals) {
    put(m.date, 'Food · ' + m.name, 1, true);
    for (const k of ['kcal', 'protein', 'fat', 'carbs'] as const) put(m.date, k, m[k], true);
  }
  // Zero means no matching item among records for that day, not no intake/activity.
  for (const [prefix, dates] of [
    ['Food · ', data.meals.map((m) => m.date)],
    ['Workout · ', data.workouts.filter((w) => w.done).map((w) => w.date)],
    ['Intensity · ', data.workouts.filter((w) => w.done).map((w) => w.date)],
  ] as const) {
    const names = new Set([...days.values()].flatMap((r) => [...r.keys()].filter((k) => k.startsWith(prefix))));
    for (const date of new Set(dates)) for (const key of names) if (!days.get(date)?.has(key)) put(date, key, 0);
  }
  for (const e of data.events) put(e.date, 'Calendar activities', 1, true);
  for (const r of data.reminders.filter((r) => r.kind !== 'other')) {
    for (const key of r.done ?? []) put(key.slice(0, 10), 'Taken · ' + r.title, 1, true);
  }
  return days;
}

function ranks(values: number[]) {
  const sorted = values.slice().sort((a, b) => a - b);
  const rank = new Map<number, number>();
  for (let i = 0; i < sorted.length;) {
    let end = i + 1;
    while (end < sorted.length && sorted[end] === sorted[i]) end++;
    rank.set(sorted[i], (i + end - 1) / 2);
    i = end;
  }
  return values.map((v) => rank.get(v)!);
}
export function spearman(pairs: { x: number; y: number }[]) {
  const x = ranks(pairs.map((p) => p.x)),
    y = ranks(pairs.map((p) => p.y));
  const mid = (pairs.length - 1) / 2;
  let xy = 0,
    xx = 0,
    yy = 0;
  for (let i = 0; i < x.length; i++) {
    xy += (x[i] - mid) * (y[i] - mid);
    xx += (x[i] - mid) ** 2;
    yy += (y[i] - mid) ** 2;
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : undefined;
}
export function comparison(days: Diary, first: string, second: string, lag: number, start: string, end: string) {
  const pairs = [...days.keys()].sort().flatMap((date) => {
    const target = addDays(date, lag);
    const x = days.get(date)?.get(first),
      y = days.get(target)?.get(second);
    return date >= start && target <= end && x !== undefined && y !== undefined ? [{ date, target, x, y }] : [];
  });
  const weeks = new Map<string, typeof pairs>();
  for (const p of pairs) {
    const week = startOfWeek(p.date);
    weeks.set(week, [...(weeks.get(week) ?? []), p]);
  }
  const effects = [...weeks.values()]
    .filter((w) => w.length >= 4)
    .map(spearman)
    .filter((v): v is number => v !== undefined && v !== 0);
  const positive = effects.filter((v) => v > 0).length;
  // Exact two-sided sign test across weekly effects, assuming independent weeks.
  let mass = 2 ** -effects.length,
    tail = mass;
  for (let i = 1; i <= Math.min(positive, effects.length - positive); i++) {
    mass *= (effects.length - i + 1) / i;
    tail += mass;
  }
  const balanced = (key: 'x' | 'y') => {
    const counts = new Map<number, number>();
    for (const p of pairs) counts.set(p[key], 1 + (counts.get(p[key]) ?? 0));
    return counts.size > 1 && pairs.length - Math.max(...counts.values()) >= 5;
  };
  const rho = spearman(pairs);
  const tests = Math.max(1, new Set([...days.values()].flatMap((r) => [...r.keys()])).size ** 2 * 3);
  // Suppress a pooled association that reverses within a sufficiently observed
  // bleeding or activity stratum. Unrecorded covariates cannot be adjusted.
  const reversal = ['Bleeding', 'Workout minutes'].some((key) => {
    if (key === first || key === second || rho === undefined) return false;
    return [false, true].some((present) => {
      const group = pairs.filter((p) => {
        const value = days.get(p.date)?.get(key);
        return value !== undefined && value > 0 === present;
      });
      if (group.length < 12) return false;
      const within = spearman(group);
      return within !== undefined && within * rho < -0.05;
    });
  });
  const supported =
    !reversal &&
    first !== second &&
    balanced('x') &&
    balanced('y') &&
    effects.length >= 6 &&
    rho !== undefined &&
    Math.sign(rho) === Math.sign(2 * positive - effects.length) &&
    2 * tail * tests < 0.05;
  return { pairs, rho, supported, weeks: effects.length, pAdjusted: Math.min(1, 2 * tail * tests) };
}
