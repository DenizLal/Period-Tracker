type Group = 'flow' | 'pain' | 'energy' | 'mood' | 'symptoms';

export function checkInGroups(male: boolean, onPeriod: boolean, compact: boolean): Group[] {
  // Keep mood visible even when bleeding and pain move ahead of it.
  if (male) return compact ? ['energy', 'mood', 'symptoms'] : ['energy', 'mood', 'symptoms', 'pain'];
  if (onPeriod) return compact ? ['flow', 'pain', 'energy', 'mood'] : ['flow', 'pain', 'energy', 'mood', 'symptoms'];
  return compact ? ['energy', 'mood', 'flow'] : ['energy', 'mood', 'flow', 'symptoms', 'pain'];
}
