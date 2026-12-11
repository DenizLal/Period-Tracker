import { expect, it, vi } from 'vitest';

const legacy = {
  state: {
    settings: { onboarded: true, tabs: { calendar: false }, language: 'de' },
    logs: { '2026-03-29': { sleep: 7, energy: 4 } },
    workouts: [{ id: 'existing' }],
  },
  version: 1,
};
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async () => JSON.stringify(legacy),
    setItem: async () => {},
    multiRemove: async () => {},
  },
}));
vi.mock('expo-localization', () => ({ getLocales: () => [] }));

it('hydrates older diaries and restores real sleep sessions after replaying the tour', async () => {
  const { useStore } = await import('./store');
  await useStore.persist.rehydrate();
  const s = useStore.getState();
  expect(s.sessions).toEqual([]);
  expect(s.settings.tabs).toMatchObject({ calendar: false, sleep: true, insights: true });
  expect(s.logs).toEqual(legacy.state.logs);
  expect(s.workouts).toEqual(legacy.state.workouts);
  const entry = { id: 'real', source: 'manual' as const, date: '2026-03-29', nap: true, awakenings: [] };
  s.saveSession(entry);
  s.startGuide();
  expect(useStore.getState().sessions).toEqual([]);
  s.saveSession({ ...entry, id: 'practice' });
  s.finishGuide();
  expect(useStore.getState().sessions).toEqual([entry]);
  expect(useStore.getState().logs).toEqual(legacy.state.logs);
});
