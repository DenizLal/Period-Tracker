import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import {
  CycleInput,
  Period,
  assessRegularity,
  backToRegular,
  buildContext,
  cycleAlerts,
  dayInfo,
  predictPeriods,
} from './cycle';

/** Build periods from a start date and a list of cycle lengths. */
function periodsFrom(start: string, lengths: number[], bleed = 5): Period[] {
  const out: Period[] = [{ start, end: addDays(start, bleed - 1) }];
  let d = start;
  for (const l of lengths) {
    d = addDays(d, l);
    out.push({ start: d, end: addDays(d, bleed - 1) });
  }
  return out;
}

const base = (over: Partial<CycleInput>): CycleInput => ({
  periods: [],
  today: '2026-11-29',
  mode: 'natural',
  ...over,
});

describe('predictPeriods', () => {
  it('returns nothing without data or in hormonal mode', () => {
    expect(predictPeriods(base({}))).toEqual([]);
    expect(predictPeriods(base({ mode: 'hormonal', periods: periodsFrom('2026-10-01', [28]) }))).toEqual([]);
  });

  it('predicts a tight range for a regular cycle', () => {
    const periods = periodsFrom('2026-06-01', [28, 28, 29, 28, 28]); // last start 2026-10-20
    const [next] = predictPeriods(base({ periods, today: '2026-11-01' }));
    expect(next.likely).toBe('2026-11-17'); // 20 Oct + 28-day average
    expect(next.earliest).toBe('2026-11-15'); // minimum window of ±2 days
    expect(next.confidence).toBe('high');
  });

  it('widens the range for variable cycles', () => {
    const periods = periodsFrom('2026-05-01', [24, 34, 27, 36, 25]);
    const [next] = predictPeriods(base({ periods, today: '2026-10-20' }));
    expect(next.confidence).toBe('low');
  });

  it('uses confirmed ovulation + luteal length when available', () => {
    const periods = periodsFrom('2026-09-01', [30, 30]); // last start 2026-10-31
    const [next] = predictPeriods(base({ periods, today: '2026-11-20', ovulationDates: ['2026-11-15'] }));
    expect(next.basedOnOvulation).toBe(true);
    expect(next.likely).toBe('2026-11-27'); // 15 Nov + 12-day default luteal
  });

  it('treats an overdue period as expected now', () => {
    const periods = periodsFrom('2026-08-01', [28, 28]); // last start 2026-09-26
    const [next] = predictPeriods(base({ periods, today: '2026-11-10' }));
    expect(next.earliest).toBe('2026-11-10');
  });

  it('ignores bleeds from before stopping the pill', () => {
    const periods = [...periodsFrom('2026-05-01', [28, 28, 28]), { start: '2026-10-20' }];
    const preds = predictPeriods(base({ mode: 'postPill', lastPillDate: '2026-10-15', periods, today: '2026-10-25' }));
    expect(preds[0].likely).toBe(addDays('2026-10-20', 29)); // default length, no post-pill cycles yet
    expect(preds[0].confidence).toBe('low'); // post-pill: wide window
  });
});

describe('dayInfo', () => {
  it('marks logged period, follicular, fertile, ovulation and luteal days', () => {
    const periods = periodsFrom('2026-09-01', [28, 28]); // starts 09-01, 09-29, 10-27
    const ctx = buildContext(base({ periods, today: '2026-11-01' }));
    expect(dayInfo(ctx, '2026-09-30').phase).toBe('period');
    expect(dayInfo(ctx, '2026-09-30').predicted).toBe(false);
    // next start 10-27, luteal 12 -> ovulation 10-15, fertile 10-10..10-16
    expect(dayInfo(ctx, '2026-10-05').phase).toBe('follicular');
    expect(dayInfo(ctx, '2026-10-11').phase).toBe('fertile');
    expect(dayInfo(ctx, '2026-10-15').phase).toBe('ovulation');
    expect(dayInfo(ctx, '2026-10-20').phase).toBe('luteal');
    expect(dayInfo(ctx, '2026-10-20').cycleDay).toBe(22);
  });

  it('marks predicted periods as predicted', () => {
    const periods = periodsFrom('2026-09-01', [28, 28]);
    const ctx = buildContext(base({ periods, today: '2026-11-01' }));
    const info = dayInfo(ctx, '2026-11-24'); // 10-27 + 28
    expect(info.phase).toBe('period');
    expect(info.predicted).toBe(true);
  });

  it('marks future days of the current period as predicted', () => {
    const ctx = buildContext(base({ periods: [...periodsFrom('2026-10-01', [28]), { start: '2026-10-29' }], today: '2026-10-30' }));
    expect(dayInfo(ctx, '2026-10-30')).toMatchObject({ phase: 'period', predicted: false });
    expect(dayInfo(ctx, '2026-10-31')).toMatchObject({ phase: 'period', predicted: true });
  });

  it('keeps counting cycle days when the period is late', () => {
    const periods = periodsFrom('2026-09-01', [28, 28]); // last start 10-27, expected ~11-24
    const ctx = buildContext(base({ periods, today: '2026-12-02' }));
    expect(dayInfo(ctx, '2026-12-02')).toMatchObject({ cycleDay: 37, phase: 'luteal' });
  });

  it('shows no phases in hormonal mode', () => {
    const ctx = buildContext(base({ mode: 'hormonal', periods: periodsFrom('2026-09-01', [28]) }));
    expect(dayInfo(ctx, '2026-09-15').phase).toBe('none');
  });
});

describe('assessRegularity (FIGO 2018)', () => {
  it('needs 3 cycles', () => {
    expect(assessRegularity(base({ periods: periodsFrom('2026-08-01', [28, 29]) })).status).toBe('notEnoughData');
  });
  it('regular when spread is within limit', () => {
    const r = assessRegularity(base({ periods: periodsFrom('2026-03-01', [27, 30, 29, 31]), birthYear: 1996 }));
    expect(r.status).toBe('regular');
    expect(r.limit).toBe(7);
  });
  it('irregular when spread exceeds limit', () => {
    const r = assessRegularity(base({ periods: periodsFrom('2026-03-01', [24, 36, 28, 33]), birthYear: 1996 }));
    expect(r.status).toBe('irregular');
    expect(r.spread).toBe(12);
  });
});

describe('backToRegular', () => {
  const pill = '2026-10-01';
  it('waits for the first period, then flags at 90 days', () => {
    expect(backToRegular(base({ mode: 'postPill', lastPillDate: pill, today: '2026-10-20' }))?.stage).toBe('waitingFirst');
    expect(backToRegular(base({ mode: 'postPill', lastPillDate: pill, today: '2026-12-31' }))?.stage).toBe('checkup');
  });
  it('is settling during the first 3 cycles', () => {
    const periods = periodsFrom('2026-10-04', [33]);
    expect(backToRegular(base({ mode: 'postPill', lastPillDate: pill, periods, today: '2026-11-20' }))?.stage).toBe('settling');
  });
  it('reports regular after 3 regular cycles', () => {
    const periods = periodsFrom('2026-06-04', [30, 29, 31]);
    const r = backToRegular(base({ mode: 'postPill', lastPillDate: '2026-06-01', periods, today: '2026-09-20' }));
    expect(r?.stage).toBe('regular');
  });
  it('is not shown outside post-pill mode', () => {
    expect(backToRegular(base({}))).toBeNull();
  });
});

describe('cycleAlerts', () => {
  it('warns after 90 days without a period', () => {
    const a = cycleAlerts(base({ periods: periodsFrom('2026-08-01', []), today: '2026-11-01' }));
    expect(a.map((x) => x.id)).toContain('noPeriod90');
  });
  it('warns when cycles are repeatedly outside 24–38 days', () => {
    const a = cycleAlerts(base({ periods: periodsFrom('2026-05-01', [42, 45, 40]), today: '2026-09-20' }));
    expect(a.map((x) => x.id)).toContain('outOfRange');
  });
  it('warns about repeated heavy bleeding', () => {
    const periods = periodsFrom('2026-09-01', [28, 28]);
    const heavy = ['2026-09-02', '2026-10-27'];
    const a = cycleAlerts(base({ periods, today: '2026-11-01' }), heavy);
    expect(a.map((x) => x.id)).toContain('heavyFlow');
  });
  it('stays quiet for a normal cycle', () => {
    const periods = periodsFrom('2026-08-04', [28, 29, 28]); // last start 10-28
    expect(cycleAlerts(base({ periods, today: '2026-11-10' }))).toEqual([]);
  });
});
