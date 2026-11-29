import { describe, expect, it } from 'vitest';
import { Reminder, occurrences, occursOn, pruneDone, scheduleLabel } from './reminders';

const base: Reminder = { id: 'r', title: 'Iron', kind: 'supplement', times: ['08:00'], repeat: 'daily', start: '2026-11-01', notify: true };

describe('reminders', () => {
  it('daily reminders start on their first day', () => {
    expect(occursOn(base, '2026-10-31')).toBe(false);
    expect(occursOn(base, '2026-11-01')).toBe(true);
    expect(occursOn(base, '2027-02-11')).toBe(true);
  });

  it('once means only that date', () => {
    const r: Reminder = { ...base, repeat: 'once', start: '2026-12-03' };
    expect(occursOn(r, '2026-12-03')).toBe(true);
    expect(occursOn(r, '2026-12-04')).toBe(false);
  });

  it('weekday reminders only on chosen days', () => {
    // 30 Nov 2026 is a Monday, 1 Dec a Tuesday
    const r: Reminder = { ...base, repeat: 'weekdays', weekdays: [1, 3, 5] };
    expect(occursOn(r, '2026-11-30')).toBe(true);
    expect(occursOn(r, '2026-12-01')).toBe(false);
    expect(occursOn(r, '2026-12-02')).toBe(true);
  });

  it('lists every time of a day, sorted, with done state', () => {
    const r: Reminder = { ...base, times: ['08:00', '20:00'], done: ['2026-11-29 20:00'] };
    const pill: Reminder = { ...base, id: 'p', title: 'Pill', kind: 'pill', times: ['09:00'] };
    const list = occurrences([r, pill], '2026-11-29');
    expect(list.map((o) => `${o.time} ${o.reminder.title} ${o.done}`)).toEqual(['08:00 Iron false', '09:00 Pill false', '20:00 Iron true']);
  });

  it('every other day counts from the start', () => {
    const r: Reminder = { ...base, repeat: 'interval', every: 2 };
    expect(['2026-11-01', '2026-11-02', '2026-11-03', '2026-12-01'].map((d) => occursOn(r, d))).toEqual([true, false, true, true]);
    expect(scheduleLabel(r)).toBe('Every other day · 08:00');
  });

  it('describes the schedule', () => {
    expect(scheduleLabel(base)).toBe('Every day · 08:00');
    expect(scheduleLabel({ ...base, repeat: 'weekdays', weekdays: [5, 1, 3] })).toBe('Mon, Wed, Fri · 08:00');
  });

  it('forgets old done marks', () => {
    expect(pruneDone(['2026-01-01 08:00', '2026-11-20 08:00'], '2026-11-29')).toEqual(['2026-11-20 08:00']);
  });
});
