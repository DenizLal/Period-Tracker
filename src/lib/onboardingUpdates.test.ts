import { expect, it } from 'vitest';
import { buildContext, calendarDayInfo, dayInfo, predictPeriods, type CycleInput } from './cycle';
import { addDays } from './dates';
import { weeklyLoss, computePlan } from './nutrition';
import { startNight, dueNight, finishNight, durations, timestamp } from './sleep';
import { observations } from './insights';

const input: CycleInput = {
  today: '2026-03-22', mode: 'natural',
  periods: [{ start: '2026-01-04', end: '2026-01-08' }, { start: '2026-02-01', end: '2026-02-05' }],
};

it('retains the original missed window without restarting the actual cycle', () => {
  const context = buildContext(input);
  const expected = predictPeriods({ ...input, today: '2026-02-10' })[0].likely;
  expect(expected).toBe('2026-03-01');
  for (const offset of [0, 1, 4]) {
    expect(calendarDayInfo(context, addDays(expected, offset))).toMatchObject({ phase: 'period', predicted: true });
  }
  expect(dayInfo(context, expected).cycleDay).toBe(29);
  expect(dayInfo(context, input.today).cycleDay).toBe(50);
  expect(calendarDayInfo(context, '2026-03-06').phase).not.toBe('period');
  expect(calendarDayInfo(buildContext({ ...input, mode: 'hormonal' }), expected).phase).not.toBe('period');
  const logged = buildContext({ ...input, periods: [...input.periods, { start: expected, end: '2026-03-04' }] });
  expect(calendarDayInfo(logged, expected)).toMatchObject({ phase: 'period', predicted: false });
});

it('keeps an ovulation-based missed prediction and clears it after a later actual start', () => {
  const data = { ...input, ovulationDates: ['2026-02-20'] };
  const expected = predictPeriods({ ...data, today: '2026-02-22' })[0].likely;
  expect(calendarDayInfo(buildContext(data), expected)).toMatchObject({ phase: 'period', predicted: true });
  const logged = buildContext({ ...data, periods: [...data.periods, { start: '2026-03-12', end: '2026-03-16' }] });
  expect(calendarDayInfo(logged, expected).phase).not.toBe('period');
});

it('accepts a custom pace and preserves the calorie floor', () => {
  for (const text of ['0.37','0,37','.37']) expect(weeklyLoss(text)).toBe(0.37);
  for (const text of ['','0','-1','1.01','0.3kg','NaN']) expect(weeklyLoss(text)).toBe(0);
  const profile = { age: 30, sex: 'male', heightCm: 180, weightKg: 80, activity: 'light', goal: 'lose', pace: 0.37, addExercise: false, lutealFlex: false } as const;
  const plan = computePlan(profile);
  expect(plan.kcal).toBe(2040); // target rounds to the nearest 10 kcal
  expect(computePlan({ ...profile, pace: 1, activity: 'sedentary' }).kcal).toBe(1500);
});

it('resumes one bedtime record after midnight without counting unfinished sleep', () => {
  const night = startNight('one', new Date(2026, 11, 31, 23, 45));
  expect(night.date).toBe('2027-01-01');
  expect(dueNight([night], new Date(2027, 0, 1, 2))).toBeUndefined();
  expect(dueNight([night], new Date(2027, 0, 1, 7))).toEqual(night);
  expect(observations({ sessions: [night], logs: {}, meals: [], workouts: [], events: [], reminders: [] }).size).toBe(0);
  expect(finishNight(night)).toBeUndefined();
  const complete = finishNight({ ...night, asleep: timestamp('2027-01-01T00:15'), wake: timestamp('2027-01-01T07:45'), quality: 4 })!;
  expect(complete.id).toBe(night.id);
  expect(complete.bed).toBe(night.bed);
  expect(durations(complete).sleep).toBe(450);
  expect(dueNight([complete], new Date(2027, 0, 1, 8))).toBeUndefined();
});

it('handles going to bed after midnight and rejects reversed times', () => {
  const night = startNight('late', new Date(2026, 10, 4, 1, 10));
  expect(night.date).toBe('2026-11-04');
  expect(finishNight({ ...night, asleep: timestamp('2026-11-04T02:00'), wake: timestamp('2026-11-04T01:55'), quality: 3 })).toBeUndefined();
});
