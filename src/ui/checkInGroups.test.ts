import { expect, it } from 'vitest';
import { checkInGroups } from './checkInGroups';

it('keeps mood alongside the existing period-day shortcuts after logging flow', () => {
  expect(checkInGroups(false, true, true)).toEqual(['flow', 'pain', 'energy', 'mood']);
});

it('shows mood once in every check-in and keeps bleeding out of male profiles', () => {
  for (const male of [false, true]) {
    for (const onPeriod of [false, true]) {
      for (const compact of [false, true]) {
        const groups = checkInGroups(male, onPeriod, compact);
        expect(groups.filter(group => group === 'mood')).toHaveLength(1);
        expect(groups.includes('flow')).toBe(!male);
        if (!compact) expect(groups).toEqual(expect.arrayContaining(['pain', 'energy', 'symptoms']));
      }
    }
  }
});
