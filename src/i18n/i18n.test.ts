import { describe, expect, it } from 'vitest';
import { tr } from './index';
import { STRINGS } from './strings';

describe('translations', () => {
  it('every row has all four languages', () => {
    for (const r of STRINGS) {
      expect(r.length, r[0]).toBe(4);
      r.forEach((x) => expect(x.trim().length, r[0]).toBeGreaterThan(0));
    }
  });

  it('no English text has two different translations', () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const r of STRINGS) {
      const key = r[0];
      const val = r.slice(1).join('|');
      if (seen.has(key) && seen.get(key) !== val) clashes.push(key);
      seen.set(key, val);
    }
    expect(clashes).toEqual([]);
  });

  it('placeholders are kept in every language', () => {
    for (const r of STRINGS) {
      const ph = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join();
      for (const x of r.slice(1)) expect(ph(x), r[0]).toBe(ph(r[0]));
    }
  });

  it('translates exact texts and templates', () => {
    expect(tr('Today', 'de')).toBe('Heute');
    expect(tr('Next period in ~6 days · 2–8 Dec', 'de')).toBe('Nächste Periode in ~6 Tagen · 2–8 Dec');
    expect(tr('Cycle day 23 · Luteal phase (estimate)', 'tr')).toBe('Döngü günü 23 · Luteal evre (tahmin)');
    expect(tr('Logged: Calm, Bloating', 'uk')).toBe('Записано: Спокійна, Здуття');
    expect(tr('Every day · 08:00 · no notification', 'de')).toBe('Jeden Tag · 08:00 · keine Mitteilung');
    expect(tr('  Today ', 'de')).toBe('  Heute ');
    expect(tr('Something unknown', 'de')).toBe('Something unknown');
    expect(tr('Today', 'en')).toBe('Today');
  });
});
