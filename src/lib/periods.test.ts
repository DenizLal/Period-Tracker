import { describe, expect, it } from 'vitest';
import { derivePeriods, ovulationFromLH } from './periods';

describe('derivePeriods', () => {
  it('groups consecutive flow days into one period', () => {
    const p = derivePeriods(
      { '2026-10-01': 'medium', '2026-10-02': 'heavy', '2026-10-03': 'light', '2026-10-05': 'spotting', '2026-10-29': 'medium', '2026-10-30': 'medium' },
      '2026-11-20',
    );
    expect(p).toEqual([
      { start: '2026-10-01', end: '2026-10-05' },
      { start: '2026-10-29', end: '2026-10-30' },
    ]);
  });

  it('ignores spotting on its own', () => {
    expect(derivePeriods({ '2026-10-14': 'spotting' }, '2026-11-01')).toEqual([]);
  });

  it('leaves the end open for an ongoing period', () => {
    expect(derivePeriods({ '2026-11-28': 'medium', '2026-11-29': 'heavy' }, '2026-11-29')).toEqual([{ start: '2026-11-28', end: undefined }]);
  });
});

describe('ovulationFromLH', () => {
  it('uses the day after the first positive test of each run', () => {
    expect(ovulationFromLH(['2026-10-14', '2026-10-15', '2026-11-12'])).toEqual(['2026-10-15', '2026-11-13']);
  });
});
