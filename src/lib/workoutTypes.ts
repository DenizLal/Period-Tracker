/** Names and icons for workout types. Custom types (typed by the user) fall back to a generic icon. */
export const WORKOUT_TYPE_INFO: Record<string, { label: string; icon: string }> = {
  cardio: { label: 'Cardio', icon: 'heart' },
  strength: { label: 'Strength', icon: 'barbell' },
  yoga: { label: 'Yoga', icon: 'flower' },
  stretching: { label: 'Stretching', icon: 'body' },
  swimming: { label: 'Swimming', icon: 'water' },
  walking: { label: 'Walking', icon: 'walk' },
  running: { label: 'Running', icon: 'speedometer' },
  cycling: { label: 'Cycling', icon: 'bicycle' },
  pilates: { label: 'Pilates', icon: 'accessibility' },
  hiit: { label: 'HIIT', icon: 'flash' },
  dance: { label: 'Dance', icon: 'musical-notes' },
};

export function workoutLabel(type: string): string {
  return WORKOUT_TYPE_INFO[type]?.label ?? type;
}

export function workoutIcon(type: string): string {
  return WORKOUT_TYPE_INFO[type]?.icon ?? 'fitness';
}

/** "45 min Running" */
export function workoutTitle(w: { type: string; minutes: number }): string {
  return `${w.minutes} min ${workoutLabel(w.type)}`;
}
