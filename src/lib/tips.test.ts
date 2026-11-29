import { describe, expect, it } from 'vitest';
import { TIPS, suggestWorkout, tipOfTheDay } from './tips';

describe('suggestWorkout', () => {
  it('goes gentle with strong pain or exhaustion', () => {
    expect(suggestWorkout({ pain: 3, energy: 4, goal: 'loseFat', workoutsThisWeek: 0 }).intensity).toBe('easy');
    expect(suggestWorkout({ pain: 0, energy: 1, goal: 'loseFat', workoutsThisWeek: 0 }).intensity).toBe('easy');
  });
  it('suggests an easy session with moderate pain or low energy', () => {
    expect(suggestWorkout({ pain: 2, energy: 3, goal: 'general', workoutsThisWeek: 0 }).title).toBe('Easy session');
  });
  it('goes hard when energy is high, in any phase', () => {
    expect(suggestWorkout({ energy: 5, phase: 'period', goal: 'buildMuscle', workoutsThisWeek: 1 }).intensity).toBe('hard');
  });
  it('suggests recovery after a big week', () => {
    expect(suggestWorkout({ energy: 3, goal: 'endurance', workoutsThisWeek: 5 }).intensity).toBe('rest');
  });
});

describe('tips', () => {
  it('every tip has a source', () => {
    for (const t of TIPS) expect(t.source.url).toMatch(/^https:\/\//);
  });
  it('tip of the day never shows a myth and fits the phase', () => {
    for (let d = 0; d < 30; d++) {
      const t = tipOfTheDay('luteal', d);
      expect(t.evidence).not.toBe('myth');
      if (t.phases) expect(t.phases).toContain('luteal');
    }
  });
});
