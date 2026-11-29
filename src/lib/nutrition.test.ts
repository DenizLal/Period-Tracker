import { describe, expect, it } from 'vitest';
import { NutritionProfile, bmr, computePlan, dailyTarget, estimateBurned } from './nutrition';

const base: NutritionProfile = { sex: 'female', age: 30, heightCm: 168, weightKg: 70, activity: 'light', goal: 'lose', pace: 0.5, addExercise: true, lutealFlex: false };

describe('nutrition plan', () => {
  it('uses Mifflin–St Jeor', () => {
    // 10*70 + 6.25*168 - 5*30 - 161 = 1439
    expect(Math.round(bmr(base))).toBe(1439);
  });

  it('creates a moderate deficit for weight loss', () => {
    const p = computePlan(base);
    expect(p.tdee).toBe(1979); // 1439 * 1.375
    expect(p.kcal).toBe(1430); // 1979 - 550, rounded to 10
    expect(p.protein).toBe(112); // 70 kg * 1.6
    expect(p.warning).toBeUndefined();
  });

  it('never goes below 1200 kcal for women', () => {
    const p = computePlan({ ...base, weightKg: 52, heightCm: 155, activity: 'sedentary', pace: 1 });
    expect(p.kcal).toBe(1200);
    expect(p.warning).toMatch(/1200/);
  });

  it('refuses a deficit when already underweight', () => {
    const p = computePlan({ ...base, weightKg: 48, heightCm: 170 });
    expect(p.kcal).toBe(Math.round(p.tdee / 10) * 10);
    expect(p.warning).toMatch(/underweight/);
  });

  it('caps protein for higher body weights', () => {
    const p = computePlan({ ...base, weightKg: 110 });
    expect(p.protein).toBe(Math.round(25 * 1.68 ** 2 * 1.6));
  });

  it('macros add up to the calorie target', () => {
    const p = computePlan({ ...base, goal: 'maintain' });
    expect(Math.abs(p.protein * 4 + p.carbs * 4 + p.fat * 9 - p.kcal)).toBeLessThan(15);
  });

  it('adds luteal flex and exercise calories when enabled', () => {
    const profile = { ...base, lutealFlex: true };
    const plan = computePlan(profile);
    expect(dailyTarget(plan, profile, 'luteal', 200)).toBe(plan.kcal + 100 + 200);
    expect(dailyTarget(plan, { ...profile, addExercise: false }, 'follicular', 200)).toBe(plan.kcal);
  });

  it('estimates calories burned', () => {
    expect(estimateBurned('cardio', 30, 'moderate')).toBe(239);
  });
});
