/**
 * Reminders for pills, supplements and anything else: once, every day, or on
 * chosen weekdays, at one or more times. "Done" is kept per date and time.
 */
import { tr } from '../i18n';
import { ISODate, addDays, diffDays, formatDay, fromISO } from './dates';

export type ReminderKind = 'pill' | 'supplement' | 'other';
export type Repeat = 'once' | 'daily' | 'weekdays' | 'interval';

export type Reminder = {
  id: string;
  title: string;
  kind: ReminderKind;
  /** "HH:MM", sorted */
  times: string[];
  repeat: Repeat;
  /** The date for "once", otherwise the first day */
  start: ISODate;
  /** Days of the week for "weekdays": 0 = Sunday … 6 = Saturday */
  weekdays?: number[];
  /** For "interval": every n days counted from the start (2 = every other day) */
  every?: number;
  /** e.g. "1 capsule" */
  note?: string;
  /** Send a phone notification */
  notify: boolean;
  /** Taken/done: "YYYY-MM-DD HH:MM" */
  done?: string[];
};

export type Occurrence = { reminder: Reminder; date: ISODate; time: string; key: string; done: boolean };

export const KIND_LABEL: Record<ReminderKind, string> = { pill: 'Pill / medicine', supplement: 'Supplement', other: 'Other' };
export const KIND_DEFAULT_TITLE: Record<ReminderKind, string> = { pill: 'Pill', supplement: 'Supplement', other: 'Reminder' };

/** Monday first, as in Germany. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function occursOn(r: Reminder, date: ISODate): boolean {
  if (date < r.start) return false;
  if (r.repeat === 'once') return date === r.start;
  if (r.repeat === 'daily') return true;
  if (r.repeat === 'interval') return diffDays(r.start, date) % Math.max(1, r.every ?? 2) === 0;
  return (r.weekdays ?? []).includes(fromISO(date).getDay());
}

export const doneKey = (date: ISODate, time: string) => `${date} ${time}`;

/** Everything due on a date, sorted by time. */
export function occurrences(reminders: Reminder[], date: ISODate): Occurrence[] {
  const out: Occurrence[] = [];
  for (const r of reminders) {
    if (!occursOn(r, date)) continue;
    for (const time of r.times) {
      const key = doneKey(date, time);
      out.push({ reminder: r, date, time, key, done: !!r.done?.includes(key) });
    }
  }
  return out.sort((a, b) => a.time.localeCompare(b.time) || a.reminder.title.localeCompare(b.reminder.title));
}

/** "Every day · 08:00", "Mon, Wed, Fri · 20:00" or "Once · 3 Dec · 09:00". */
export function scheduleLabel(r: Reminder, fmtTime: (t: string) => string = (t) => t): string {
  const times = r.times.map(fmtTime).join(', ');
  if (r.repeat === 'once') return `Once · ${formatDay(r.start, { weekday: 'short', day: 'numeric', month: 'short' })} · ${times}`;
  if (r.repeat === 'daily') return `Every day · ${times}`;
  if (r.repeat === 'interval') return `${(r.every ?? 2) === 2 ? 'Every other day' : `Every ${r.every} days`} · ${times}`;
  const days = WEEK_ORDER.filter((d) => r.weekdays?.includes(d));
  // Day names are translated here, because the whole line has no fixed words to match.
  const dayText = days.length === 7 ? tr('Every day') : days.length === 0 ? tr('No days chosen') : days.map((d) => tr(WEEKDAY_SHORT[d])).join(', ');
  return `${dayText} · ${times}`;
}

/** Drop "done" marks older than ~4 months so storage stays small. */
export function pruneDone(done: string[] | undefined, today: ISODate): string[] | undefined {
  if (!done) return done;
  const cutoff = addDays(today, -120);
  return done.filter((k) => k.slice(0, 10) >= cutoff);
}
