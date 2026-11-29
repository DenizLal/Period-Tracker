import { useMemo } from 'react';
import type { ISODate } from '../lib/dates';
import { computePlan, dailyTarget, estimateBurned } from '../lib/nutrition';
import { useCycle } from './useCycle';
import { useStore } from './store';

/** Today's calorie budget: target, eaten, burned, remaining and macros. */
export function useNutritionDay(date: ISODate) {
  const profile = useStore((s) => s.settings.nutrition);
  const meals = useStore((s) => s.meals);
  const workouts = useStore((s) => s.workouts);
  const { info } = useCycle();

  return useMemo(() => {
    const dayMeals = meals.filter((m) => m.date === date);
    const eaten = {
      kcal: dayMeals.reduce((a, m) => a + (m.kcal ?? 0), 0),
      protein: dayMeals.reduce((a, m) => a + (m.protein ?? 0), 0),
      carbs: dayMeals.reduce((a, m) => a + (m.carbs ?? 0), 0),
      fat: dayMeals.reduce((a, m) => a + (m.fat ?? 0), 0),
    };
    const burned = workouts
      .filter((w) => w.done && w.date === date)
      .reduce((a, w) => a + (w.kcal ?? estimateBurned(w.type, w.minutes, w.intensity, profile?.weightKg)), 0);
    if (!profile) return { plan: undefined, eaten, burned };
    const plan = computePlan(profile);
    const target = dailyTarget(plan, profile, info(date).phase, burned);
    const lutealBonus = profile.lutealFlex && info(date).phase === 'luteal';
    return { plan, eaten, burned, target, remaining: target - eaten.kcal, lutealBonus };
  }, [profile, meals, workouts, date, info]);
}
