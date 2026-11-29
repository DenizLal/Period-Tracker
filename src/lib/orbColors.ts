/**
 * Colours for the "Aura Orbs" theme: every day gets its own vivid blend.
 * The main colour follows the cycle phase (reds = period, turquoise =
 * follicular, violet = fertile, amber = luteal); a second and an accent colour
 * add variety. The same date always gets the same colours.
 */
import type { Phase } from './cycle';

const FAMILIES: Record<Exclude<Phase, 'none' | 'ovulation'>, string[]> = {
  period: ['#FF4D6D', '#E0115F', '#FF6B4A', '#C9184A', '#FF758F', '#F72585', '#FF3D3D'],
  follicular: ['#00D4C8', '#22B8F0', '#14E3A0', '#0FA3B1', '#5EEAD4', '#06B6D4', '#2DD4BF'],
  fertile: ['#8B5CF6', '#C026D3', '#6366F1', '#A855F7', '#D946EF', '#4F46E5', '#7C3AED'],
  luteal: ['#FF9F1C', '#F77F00', '#FFBE0B', '#E85D04', '#FB8500', '#DC2F02', '#FFB703'],
};
const OVULATION: [string, string, string] = ['#F72585', '#7209B7', '#4CC9F0'];
const NEUTRAL: [string, string, string] = ['#D8D0C6', '#C9BFB4', '#E6DED4'];
const NEIGHBOR = { period: 'fertile', follicular: 'fertile', fertile: 'period', luteal: 'period' } as const;

/** Small deterministic random generator seeded from a string. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function orbColors(date: string, phase: Phase): [string, string, string] {
  if (phase === 'ovulation') return OVULATION;
  if (phase === 'none') return NEUTRAL;
  const rnd = seeded(date + phase);
  const pick = (list: string[]) => list[Math.floor(rnd() * list.length)];
  const fam = FAMILIES[phase];
  const others = (Object.keys(FAMILIES) as (keyof typeof FAMILIES)[]).filter((k) => k !== phase).flatMap((k) => FAMILIES[k]);
  const a = pick(fam);
  const b = rnd() < 0.45 ? pick(FAMILIES[NEIGHBOR[phase]]) : pick(fam.filter((c) => c !== a));
  const accent = rnd() < 0.7 ? pick(others) : pick(fam);
  return [a, b, accent];
}
