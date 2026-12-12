import { addDays, toISO } from './dates';

export const milestones = ['bed', 'asleep', 'wake', 'rise'] as const;
export type SleepSession = Partial<Record<(typeof milestones)[number], string>> & {
  id: string;
  date: string;
  source: 'manual' | 'apple-health' | 'garmin' | 'fitbit';
  externalId?: string;
  nap: boolean;
  pending?: boolean;
  awakenings: number[];
  quality?: number;
  energy?: number;
  dreams?: string;
  symptoms?: string;
  notes?: string;
};

// Store wall time with its original offset so travel cannot change an entry.
export function timestamp(input: string): string | undefined {
  const match = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)(Z|[+-]\d\d:\d\d)?$/.exec(input.trim());
  if (!match) return;
  const [, date, clock, offset] = match;
  const wall = date + 'T' + clock;
  const utc = new Date(wall + 'Z');
  if (!Number.isFinite(+utc) || utc.toISOString().slice(0, 16) !== wall) return;
  if (offset) return Number.isFinite(Date.parse(wall + offset)) ? wall + offset : undefined;
  const local = new Date(wall);
  const minutes = -local.getTimezoneOffset();
  if (new Date(+local + minutes * 60000).toISOString().slice(0, 16) !== wall) return;
  return wall + offsetFor(local);
}

export function durations(s: SleepSession) {
  function elapsed(start?: string, end?: string) {
    return start && end ? (Date.parse(end) - Date.parse(start)) / 60000 : undefined;
  }
  const span = elapsed(s.asleep, s.wake);
  const awake = s.awakenings.reduce((a, b) => a + b, 0);
  return { sleep: span === undefined ? undefined : span - awake, bed: elapsed(s.bed, s.rise) };
}

export function validSession(s: SleepSession) {
  const times = milestones.flatMap((k) => (s[k] ? [Date.parse(s[k]!)] : []));
  return (
    times.every((v, i) => Number.isFinite(v) && (!i || v >= times[i - 1])) &&
    s.awakenings.every((n) => Number.isFinite(n) && n >= 0) &&
    (durations(s).sleep ?? 0) >= 0
  );
}

// Circular mean treats 23:55 and 00:05 as ten minutes apart.
export function bedtimeStats(sessions: SleepSession[]) {
  const times = sessions.flatMap((s) => (s.bed && !s.nap ? [s.bed.slice(11, 16)] : []));
  if (!times.length) return;
  const angles = times.map((clock) => {
    const [h, m] = clock.split(':').map(Number);
    return ((h * 60 + m) * Math.PI) / 720;
  });
  const x = angles.reduce((s, a) => s + Math.cos(a), 0),
    y = angles.reduce((s, a) => s + Math.sin(a), 0);
  const r = Math.min(1, Math.hypot(x, y) / times.length);
  if (r < 0.001) return;
  const minute = (Math.round((Math.atan2(y, x) * 720) / Math.PI) + 1440) % 1440;
  return {
    clock: String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0'),
    spread: times.length < 2 ? undefined : Math.round((Math.sqrt(-2 * Math.log(r)) * 720) / Math.PI),
  };
}

export function startNight(id: string, now: Date): SleepSession {
  const local = toISO(now) + 'T' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const bed = local + offsetFor(now);
  return { id, bed, date: wakeDate(bed), pending: true, source: 'manual', nap: false, awakenings: [] };
}

function offsetFor(now: Date) {
  const minutes = -now.getTimezoneOffset();
  return (minutes < 0 ? '-' : '+') + String(Math.floor(Math.abs(minutes) / 60)).padStart(2, '0') + ':' + String(Math.abs(minutes) % 60).padStart(2, '0');
}

export function wakeDate(bed: string) {
  return addDays(bed.slice(0, 10), Number(bed.slice(11, 13)) < 4 ? 0 : 1);
}

export function dueNight(sessions: SleepSession[], now: Date) {
  const date = toISO(now);
  return sessions.find(item => item.pending && item.bed && (item.date < date || (item.date === date && now.getHours() >= 4)));
}

export function finishNight(session: SleepSession): SleepSession | undefined {
  if (!session.pending) return session;
  if (!session.bed || !session.asleep || !session.wake || !session.quality || !validSession(session) || Date.parse(session.wake) <= Date.parse(session.asleep)) return;
  return { ...session, pending: undefined, date: session.wake.slice(0, 10) };
}
