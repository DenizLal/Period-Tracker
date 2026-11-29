import { describe, expect, it } from 'vitest';
import { orbColors } from './orbColors';

describe('orbColors', () => {
  it('is stable for the same date', () => {
    expect(orbColors('2026-11-03', 'period')).toEqual(orbColors('2026-11-03', 'period'));
  });
  it('varies between days', () => {
    const set = new Set(Array.from({ length: 10 }, (_, i) => orbColors(`2026-11-1${i}`, 'luteal').join()));
    expect(set.size).toBeGreaterThan(5);
  });
  it('uses the phase family for the main colour', () => {
    const reds = ['#FF4D6D', '#E0115F', '#FF6B4A', '#C9184A', '#FF758F', '#F72585', '#FF3D3D'];
    for (let d = 1; d <= 9; d++) expect(reds).toContain(orbColors(`2026-11-0${d}`, 'period')[0]);
  });
  it('has a fixed blend for ovulation', () => {
    expect(orbColors('2026-11-20', 'ovulation')).toEqual(['#F72585', '#7209B7', '#4CC9F0']);
  });
});
