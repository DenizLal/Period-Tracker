/**
 * Calorie and protein plan, Yazio-style. Formulas and limits come from
 * docs/RESEARCH.md section 7. Keep the two in sync.
 */
import type { Phase } from './cycle';

export type Sex = 'female' | 'male';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'very';
export type WeightGoal = 'lose' | 'maintain' | 'gain';

export type NutritionProfile = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: WeightGoal;
  /** kg per week; ignored for maintain */
  pace: number;
  targetWeightKg?: number;
  /** Add calories burned in logged workouts to the daily budget. */
  addExercise: boolean;
  /** Allow a few more calories in the luteal phase. */
  lutealFlex: boolean;
};

export type NutritionPlan = {
  bmr: number;
  tdee: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Shown to the user when the plan was adjusted for safety. */
  warning?: string;
};

export const ACTIVITY: Record<Activity, { factor: number; label: string; desc: string }> = {
  sedentary: { factor: 1.2, label: 'Mostly sitting', desc: 'Desk job, little exercise' },
  light: { factor: 1.375, label: 'Lightly active', desc: 'Exercise 1–3× a week or on your feet a lot' },
  moderate: { factor: 1.55, label: 'Active', desc: 'Exercise 3–5× a week' },
  very: { factor: 1.725, label: 'Very active', desc: 'Hard exercise 6–7× a week or a physical job' },
};

/** Mifflin–St Jeor resting energy expenditure (kcal/day). */
export function bmr(p: Pick<NutritionProfile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'female' ? -161 : 5);
}

export function bmi(weightKg: number, heightCm: number): number {
  const h = heightCm / 100;
  return weightKg / (h * h);
}

/** Lowest daily target the app will set (common guideline floor). */
export const MIN_KCAL: Record<Sex, number> = { female: 1200, male: 1500 };
/** ~7,700 kcal per kg of body weight change: a rough rule of thumb. */
const KCAL_PER_KG = 7700;

export function weeklyLoss(text: string) {
  const clean = text.trim().replace(',', '.');
  if (!/^(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)$/.test(clean)) return 0;
  const amount = Number(clean);
  return amount > 0 && amount <= 1 ? amount : 0;
}

export function computePlan(p: NutritionProfile): NutritionPlan {
  const base = bmr(p);
  const tdee = base * ACTIVITY[p.activity].factor;
  let kcal = tdee;
  let warning: string | undefined;
  const currentBmi = bmi(p.weightKg, p.heightCm);

  if (p.goal === 'lose') {
    if (currentBmi < 18.5) {
      warning = 'Your weight is already in the underweight range, so the plan is set to maintain your weight. Please talk to a doctor before trying to lose weight.';
    } else {
      kcal = tdee - (Math.min(p.pace, 1) * KCAL_PER_KG) / 7;
    }
  } else if (p.goal === 'gain') {
    kcal = tdee + (Math.min(p.pace, 0.5) * KCAL_PER_KG) / 7;
  }

  if (kcal < MIN_KCAL[p.sex]) {
    kcal = MIN_KCAL[p.sex];
    warning = warning ?? `Your target was raised to ${MIN_KCAL[p.sex]} kcal, the lowest we recommend without medical supervision. Try a slower pace.`;
  }

  // Protein: 1.6 g per kg (more muscle-preserving when losing weight). For higher
  // body weights, use the weight at a BMI of 25 so the target stays realistic.
  const refWeight = Math.min(p.weightKg, 25 * (p.heightCm / 100) ** 2);
  const perKg = p.goal === 'maintain' ? 1.4 : 1.6;
  const protein = Math.round(refWeight * perKg);
  const fat = Math.round((kcal * 0.3) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));

  return { bmr: Math.round(base), tdee: Math.round(tdee), kcal: Math.round(kcal / 10) * 10, protein, carbs, fat, warning };
}

/** Extra kcal allowed in the luteal phase when the user opted in (see RESEARCH.md §4). */
export const LUTEAL_FLEX_KCAL = 100;

export function dailyTarget(plan: NutritionPlan, profile: NutritionProfile, phase: Phase | undefined, burned: number): number {
  return plan.kcal + (profile.lutealFlex && phase === 'luteal' ? LUTEAL_FLEX_KCAL : 0) + (profile.addExercise ? burned : 0);
}

/** Rough calories burned when the user didn't enter a number (MET-based estimate at ~65 kg). */
export function estimateBurned(type: string, minutes: number, intensity: 'easy' | 'moderate' | 'hard', weightKg = 65): number {
  const met: Record<string, number> = { cardio: 7, strength: 5, yoga: 3, stretching: 2.5, swimming: 7, walking: 3.5, cycling: 7, running: 9, pilates: 3.5, hiit: 8, dance: 5 };
  const m = (met[type] ?? 5) * (intensity === 'easy' ? 0.75 : intensity === 'hard' ? 1.25 : 1);
  return Math.round((m * 3.5 * weightKg * minutes) / 200);
}
