import { describe, expect, it } from 'vitest';
import { THEMES, Theme, classicDark } from './themeData';

/** CIE76 colour difference in Lab space; ~2.3 is "just noticeable", 20+ is clearly different. */
function hexToLab(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  const lin = (c: number) => {
    const v = c / 255;
    return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
  };
  const [r, g, b] = [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)];
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
export function deltaE(a: string, b: string) {
  const [l1, a1, b1] = hexToLab(a);
  const [l2, a2, b2] = hexToLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

const PHASES = ['period', 'follicular', 'fertile', 'ovulation', 'luteal'] as const;
const MIN_DIFFERENCE = 25;

function pairs(t: Theme) {
  const out: [string, string, number][] = [];
  for (let i = 0; i < PHASES.length; i++)
    for (let j = i + 1; j < PHASES.length; j++) out.push([PHASES[i], PHASES[j], deltaE(t.phase[PHASES[i]], t.phase[PHASES[j]])]);
  return out;
}

describe('cycle colours are easy to tell apart in every theme', () => {
  const all = [...THEMES, classicDark, ...THEMES.filter((t) => t.cardSurface).map((t) => ({ ...t.cardSurface!, name: `${t.name} (cards)` }))];
  for (const t of all) {
    it(t.name + (t === classicDark ? ' (dark)' : ''), () => {
      for (const [a, b, d] of pairs(t)) expect(d, `${a} vs ${b}`).toBeGreaterThanOrEqual(MIN_DIFFERENCE);
    });
  }
});
