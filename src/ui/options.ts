import type { CycleMode } from '../lib/cycle';
import type { Goal } from '../lib/tips';

export const MODES: { v: CycleMode; label: string; desc: string }[] = [
  { v: 'natural', label: 'Natural cycle', desc: 'No hormonal birth control' },
  { v: 'postPill', label: 'Just stopped the pill', desc: 'Tracks how your cycle returns to regular' },
  { v: 'hormonal', label: 'Hormonal birth control', desc: 'Pill, IUD, implant… with pill reminders' },
];
export const GOALS: { v: Goal; label: string }[] = [
  { v: 'loseFat', label: 'Lose fat & get fitter' },
  { v: 'buildMuscle', label: 'Build muscle' },
  { v: 'endurance', label: 'Endurance' },
  { v: 'general', label: 'General health' },
];
