import type { CycleMode } from '../lib/cycle';
import { GOAL_LABEL, Goal } from '../lib/tips';

export const MODES: { v: CycleMode; label: string; desc: string }[] = [
  { v: 'natural', label: 'Natural cycle', desc: 'No hormonal birth control' },
  { v: 'postPill', label: 'Just stopped the pill', desc: 'Tracks how your cycle returns to regular' },
  { v: 'hormonal', label: 'Hormonal birth control', desc: 'Pill, IUD, implant… with pill reminders' },
];

export const GOALS: { v: Goal; label: string }[] = (Object.keys(GOAL_LABEL) as Goal[]).map((v) => ({ v, label: GOAL_LABEL[v] }));

/** Add or remove a goal, keeping at least one. */
export function toggleGoal(goals: Goal[], g: Goal): Goal[] {
  if (goals.includes(g)) return goals.length > 1 ? goals.filter((x) => x !== g) : goals;
  return [...goals, g];
}
