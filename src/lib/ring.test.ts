import { describe, expect, it } from 'vitest';
import { buildContext, dayInfo, predictPeriods, type CycleInput } from './cycle';
import { ringModel } from './ring';

const input: CycleInput = {
  periods: [{ start: '2026-09-04', end: '2026-09-08' }, { start: '2026-10-02', end: '2026-10-06' }, { start: '2026-10-30', end: '2026-11-03' }],
  today: '2026-11-21',
  mode: 'natural',
};

function model(showFertile = true, over: Partial<CycleInput> = {}) {
  const i = { ...input, ...over };
  const ctx = buildContext(i);
  return ringModel({ today: i.today, todayInfo: dayInfo(ctx, i.today), info: (d) => dayInfo(ctx, d), next: predictPeriods(i)[0], cycleLength: ctx.cycleLength, showFertile });
}

describe('ringModel', () => {
  it('has one segment per day until the next period', () => {
    const m = model()!;
    expect(m.total).toBe(28);
    expect(m.today).toBe(23);
    expect(m.days[0].phase).toBe('period');
    expect(m.days[22].isToday).toBe(true);
    expect(m.daysToNext).toBe(6);
  });

  it('shows the fertile window and ovulation when fertility tracking is on', () => {
    const phases = model()!.days.map((d) => d.phase);
    expect(phases).toContain('fertile');
    expect(phases).toContain('ovulation');
  });

  it('hides fertile days when fertility tracking is off', () => {
    const phases = model(false)!.days.map((d) => d.phase);
    expect(phases).not.toContain('fertile');
    expect(phases).not.toContain('ovulation');
  });

  it('grows when the period is late', () => {
    const m = model(true, { today: '2026-12-05' })!;
    expect(m.today).toBe(37);
    expect(m.total).toBeGreaterThanOrEqual(37);
  });

  it('returns null without cycle data', () => {
    expect(model(true, { periods: [] })).toBeNull();
  });
});
