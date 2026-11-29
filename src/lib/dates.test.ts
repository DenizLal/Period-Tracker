import { afterEach, describe, expect, it } from 'vitest';
import { dateOrderForRegion, formatNumeric, monthGrid, setDateOrder } from './dates';

describe('date formats', () => {
  afterEach(() => setDateOrder('dmy'));
  it('uses DD.MM.YYYY by default', () => {
    expect(formatNumeric('2026-11-06')).toBe('06.11.2026');
  });
  it('uses MM/DD/YYYY for the US', () => {
    setDateOrder(dateOrderForRegion('US'));
    expect(formatNumeric('2026-11-06')).toBe('11/06/2026');
  });
  it('picks the order from the region', () => {
    expect(dateOrderForRegion('DE')).toBe('dmy');
    expect(dateOrderForRegion('us')).toBe('mdy');
    expect(dateOrderForRegion(null)).toBe('dmy');
  });
});

describe('monthGrid', () => {
  it('starts on a Monday and covers the whole month', () => {
    const g = monthGrid('2026-11-15');
    expect(g[0]).toBe('2026-10-26');
    expect(g).toContain('2026-11-30');
  });
});
