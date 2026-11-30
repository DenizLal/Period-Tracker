/**
 * Calendar-date helpers. Dates are stored as local "YYYY-MM-DD" strings so
 * a period logged on the 3rd stays on the 3rd regardless of time zone.
 */
import { Lang, localeFor } from '../i18n';
export type ISODate = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // noon avoids DST edge cases
}

export function today(): ISODate {
  return toISO(new Date());
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Whole days from a to b (b - a). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000);
}

export function isBetween(s: ISODate, start: ISODate, end: ISODate): boolean {
  return s >= start && s <= end;
}

export function startOfWeek(s: ISODate, weekStartsOn = 1): ISODate {
  const d = fromISO(s);
  const diff = (d.getDay() - weekStartsOn + 7) % 7;
  return addDays(s, -diff);
}

export function startOfMonth(s: ISODate): ISODate {
  return s.slice(0, 8) + '01';
}

export function addMonths(s: ISODate, n: number): ISODate {
  const d = fromISO(startOfMonth(s));
  d.setMonth(d.getMonth() + n);
  return toISO(d);
}

export function daysInMonth(s: ISODate): number {
  const d = fromISO(s);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

/** 6x7 grid of dates for a month view (weeks start Monday). */
export function monthGrid(s: ISODate): ISODate[] {
  const first = startOfMonth(s);
  const gridStart = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
}

export function range(start: ISODate, end: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

/**
 * Day-month order for displaying dates. 'dmy' = 06.11.2026 (Europe and most
 * of the world), 'mdy' = 11/06/2026 (US). Set once from settings at startup.
 */
export type DateOrder = 'dmy' | 'mdy';
let order: DateOrder = 'dmy';
let locale = 'en-GB';

/** Sets the date order and the language used for month and weekday names. */
export function setDateOrder(o: DateOrder, lang: Lang = 'en') {
  order = o;
  locale = localeFor(lang, o === 'mdy');
}

export function getDateOrder(): DateOrder {
  return order;
}

/** Regions that write month before day. */
const MDY_REGIONS = new Set(['US', 'PH', 'FM', 'MH', 'PW', 'AS', 'GU', 'MP', 'PR', 'UM', 'VI']);

export function dateOrderForRegion(region: string | null | undefined): DateOrder {
  return region && MDY_REGIONS.has(region.toUpperCase()) ? 'mdy' : 'dmy';
}

/** Numeric date: 06.11.2026 or 11/06/2026. */
export function formatNumeric(s: ISODate): string {
  const [y, m, d] = s.split('-');
  return order === 'mdy' ? `${m}/${d}/${y}` : `${d}.${m}.${y}`;
}

export function formatDay(s: ISODate, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return fromISO(s).toLocaleDateString(locale, opts);
}

export function formatRange(start: ISODate, end: ISODate): string {
  if (start === end) return formatDay(start);
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  if (sameMonth && order === 'mdy') return `${formatDay(start)}–${fromISO(end).getDate()}`;
  return sameMonth
    ? `${fromISO(start).getDate()}–${formatDay(end)}`
    : `${formatDay(start)} – ${formatDay(end)}`;
}

export function monthTitle(s: ISODate): string {
  return fromISO(s).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
}

export function weekdayShort(s: ISODate): string {
  return fromISO(s).toLocaleDateString(locale, { weekday: 'short' });
}
