import { describe, expect, it } from 'vitest';
import { bedtimeStats, durations, timestamp, validSession, type SleepSession } from './sleep';
const session: SleepSession = {
  id: '1',
  date: '2026-03-29',
  nap: false,
  source: 'manual',
  awakenings: [5, 10],
  bed: '2026-03-28T22:30+01:00',
  asleep: '2026-03-28T23:00+01:00',
  wake: '2026-03-29T07:00+02:00',
  rise: '2026-03-29T07:30+02:00',
};
describe('sleep diary', () => {
  it('uses elapsed time across midnight and the spring transition', () =>
    expect(durations(session)).toEqual({ sleep: 405, bed: 480 }));
  it('distinguishes the repeated autumn hour', () =>
    expect(durations({ ...session, asleep: '2026-10-25T02:30+02:00', wake: '2026-10-25T02:30+01:00' }).sleep).toBe(45));
  it('keeps missing values unknown', () => expect(durations({ ...session, wake: undefined }).sleep).toBeUndefined());
  it('rejects reversed milestones and excessive awakenings', () => {
    expect(validSession({ ...session, rise: session.bed })).toBe(false);
    expect(validSession({ ...session, awakenings: [450] })).toBe(false);
  });
  it('validates dates and retains explicit offsets', () => {
    expect(timestamp('2026-02-29 12:00')).toBeUndefined();
    expect(timestamp('2028-02-29 12:00+01:00')).toBe('2028-02-29T12:00+01:00');
  });
  it('averages bedtimes around midnight and excludes naps', () => {
    expect(
      bedtimeStats([
        { ...session, bed: '2026-03-01T23:55Z' },
        { ...session, bed: '2026-03-02T00:05Z' },
        { ...session, nap: true },
      ]),
    ).toEqual({ clock: '00:00', spread: 5 });
  });
});
