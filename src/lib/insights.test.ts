import { describe, expect, it } from 'vitest';
import { comparison, observations, spearman, type Diary } from './insights';
import { addDays } from './dates';
const empty = { sessions: [], workouts: [], meals: [], events: [], reminders: [] };
describe('personal comparisons', () => {
  it('distinguishes unlogged days and explicit negatives', () => {
    const days = observations({
      ...empty,
      logs: { a: { symptoms: ['Headache'] }, b: { restDay: true, symptomFree: true }, c: { pain: 0 } },
    });
    expect(days.get('b')?.get('Symptom · Headache')).toBe(0);
    expect(days.get('c')?.get('Symptom · Headache')).toBeUndefined();
    expect(days.get('b')?.get('Workout minutes')).toBe(0);
    expect(days.get('c')?.get('Workout minutes')).toBeUndefined();
  });
  it('uses calendar offsets and enforces both range boundaries', () => {
    const d: Diary = new Map([
      ['2026-12-31', new Map([['x', 1]])],
      ['2027-01-02', new Map([['y', 2]])],
    ]);
    const count = (lag: number, end: string) => comparison(d, 'x', 'y', lag, '2026-12-31', end).pairs.length;
    expect(count(1, '2027-01-02')).toBe(0);
    expect(count(2, '2027-01-02')).toBe(1);
    expect(count(2, '2027-01-01')).toBe(0);
  });
  it('handles ties, extreme ranks and zero variance', () => {
    expect(
      spearman([
        { x: 1, y: 4 },
        { x: 1, y: 4 },
        { x: 999999, y: 0 },
      ]),
    ).toBe(-1);
    expect(
      spearman([
        { x: 1, y: 0 },
        { x: 1, y: 3 },
      ]),
    ).toBeUndefined();
  });
  it('requires repeated weekly support and adequate groups', () => {
    const d: Diary = new Map();
    for (let i = 0; i < 140; i++)
      d.set(
        addDays('2026-01-05', i),
        new Map([
          ['x', i % 7],
          ['y', -i % 7],
          ['rare', Number(i === 3)],
        ]),
      );
    const compare = (x: string, end: string) => comparison(d, x, 'y', 0, '2026-01-05', end);
    expect(compare('x', '2026-01-11').supported).toBe(false);
    expect(compare('x', '2026-06-01').supported).toBe(true);
    expect(compare('rare', '2026-06-01').supported).toBe(false);
  });
});
