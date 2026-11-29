import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CycleMode } from '../lib/cycle';
import { DateOrder, ISODate, addDays, dateOrderForRegion, today } from '../lib/dates';
import { getLocales } from 'expo-localization';
import type { Flow } from '../lib/periods';
import type { Goal } from '../lib/tips';

export type TabKey = 'calendar' | 'health' | 'workout' | 'food';

export type DayLog = {
  flow?: Flow;
  /** 0 = none … 5 = severe */
  pain?: number;
  /** 1 = exhausted … 5 = great */
  energy?: number;
  mood?: string[];
  symptoms?: string[];
  sleep?: number;
  lh?: 'positive' | 'negative';
  temperature?: number;
  sex?: 'protected' | 'unprotected';
  pillTaken?: boolean;
  supplementsTaken?: string[];
  water?: number;
  note?: string;
};

export type CalEvent = {
  id: string;
  title: string;
  date: ISODate;
  /** "HH:MM", or undefined for all-day */
  time?: string;
  /** Optional end time "HH:MM" */
  endTime?: string;
  /** Id of the copy in the phone's calendar, when synced */
  deviceEventId?: string;
};

export type WorkoutType = 'cardio' | 'strength' | 'yoga' | 'stretching' | 'swimming' | 'walking' | 'other';

export type Workout = {
  id: string;
  date: ISODate;
  type: WorkoutType;
  minutes: number;
  intensity: 'easy' | 'moderate' | 'hard';
  done: boolean;
  note?: string;
};

export type Meal = {
  id: string;
  date: ISODate;
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  kcal?: number;
};

export type Supplement = { id: string; name: string; time: string };

export type Settings = {
  onboarded: boolean;
  /** Moods and symptoms the user added themselves. */
  customMoods: string[];
  customSymptoms: string[];
  /** 06.11.2026 or 11/06/2026 */
  dateOrder: DateOrder;
  /** True while the app shows made-up example data. */
  sampleData?: boolean;
  tabs: Record<TabKey, boolean>;
  mode: CycleMode;
  lastPillDate?: ISODate;
  birthYear?: number;
  /** One or more fitness goals; workout suggestions rotate between them. */
  goals: Goal[];
  modules: {
    fertility: boolean;
    pillReminder: boolean;
    supplements: boolean;
    sexLog: boolean;
    lhTests: boolean;
    temperature: boolean;
  };
  pillTime: string;
  checkInTime: string;
  checkInReminder: boolean;
  periodReminder: boolean;
  faceIdLock: boolean;
  syncDeviceCalendar: boolean;
  deviceCalendarId?: string;
};

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  dateOrder: detectDateOrder(),
  customMoods: [],
  customSymptoms: [],
  tabs: { calendar: true, health: true, workout: true, food: true },
  mode: 'natural',
  goals: ['general'],
  modules: { fertility: true, pillReminder: false, supplements: false, sexLog: false, lhTests: false, temperature: false },
  pillTime: '09:00',
  checkInTime: '21:00',
  checkInReminder: true,
  periodReminder: true,
  faceIdLock: false,
  syncDeviceCalendar: false,
};

type State = {
  settings: Settings;
  logs: Record<ISODate, DayLog>;
  events: CalEvent[];
  workouts: Workout[];
  meals: Meal[];
  supplements: Supplement[];
};

type Actions = {
  updateSettings: (patch: Partial<Settings>) => void;
  updateModules: (patch: Partial<Settings['modules']>) => void;
  setTab: (tab: TabKey, on: boolean) => void;
  updateLog: (date: ISODate, patch: Partial<DayLog>) => void;
  toggleInList: (date: ISODate, key: 'mood' | 'symptoms' | 'supplementsTaken', value: string) => void;
  addEvent: (e: Omit<CalEvent, 'id'>) => CalEvent;
  updateEvent: (id: string, patch: Partial<CalEvent>) => void;
  removeEvent: (id: string) => void;
  addWorkout: (w: Omit<Workout, 'id'>) => void;
  updateWorkout: (id: string, patch: Partial<Workout>) => void;
  removeWorkout: (id: string) => void;
  addMeal: (m: Omit<Meal, 'id'>) => void;
  removeMeal: (id: string) => void;
  addSupplement: (s: Omit<Supplement, 'id'>) => void;
  removeSupplement: (id: string) => void;
  loadSampleData: () => void;
  resetAll: () => void;
};

function detectDateOrder(): DateOrder {
  try {
    return dateOrderForRegion(getLocales()[0]?.regionCode);
  } catch {
    return 'dmy';
  }
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const initial: State = {
  settings: DEFAULT_SETTINGS,
  logs: {},
  events: [],
  workouts: [],
  meals: [],
  supplements: [],
};

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      updateModules: (patch) => set((s) => ({ settings: { ...s.settings, modules: { ...s.settings.modules, ...patch } } })),
      setTab: (tab, on) => set((s) => ({ settings: { ...s.settings, tabs: { ...s.settings.tabs, [tab]: on } } })),
      updateLog: (date, patch) =>
        set((s) => {
          const next = { ...s.logs[date], ...patch };
          // Drop keys explicitly cleared to undefined so storage stays small.
          (Object.keys(next) as (keyof DayLog)[]).forEach((k) => next[k] === undefined && delete next[k]);
          return { logs: { ...s.logs, [date]: next } };
        }),
      toggleInList: (date, key, value) => {
        const list = get().logs[date]?.[key] ?? [];
        const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
        get().updateLog(date, { [key]: next });
      },
      addEvent: (e) => {
        const ev = { ...e, id: uid() };
        set((s) => ({ events: [...s.events, ev] }));
        return ev;
      },
      updateEvent: (id, patch) => set((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      removeEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),
      addWorkout: (w) => set((s) => ({ workouts: [...s.workouts, { ...w, id: uid() }] })),
      updateWorkout: (id, patch) => set((s) => ({ workouts: s.workouts.map((w) => (w.id === id ? { ...w, ...patch } : w)) })),
      removeWorkout: (id) => set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) })),
      addMeal: (m) => set((s) => ({ meals: [...s.meals, { ...m, id: uid() }] })),
      removeMeal: (id) => set((s) => ({ meals: s.meals.filter((m) => m.id !== id) })),
      addSupplement: (sup) => set((s) => ({ supplements: [...s.supplements, { ...sup, id: uid() }] })),
      removeSupplement: (id) => set((s) => ({ supplements: s.supplements.filter((x) => x.id !== id) })),
      loadSampleData: () => set((s) => ({ ...sampleData(), settings: { ...s.settings, onboarded: true, sampleData: true } })),
      resetAll: () => set({ ...initial }),
    }),
    {
      name: 'alltrack-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      // Fill in settings added in newer versions so existing users get sensible defaults.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State> & { settings?: Partial<Settings> & { goal?: Goal } };
        const old: Partial<Settings> & { goal?: Goal } = p.settings ?? {};
        return {
          ...current,
          ...p,
          settings: {
            ...DEFAULT_SETTINGS,
            ...old,
            tabs: { ...DEFAULT_SETTINGS.tabs, ...old.tabs },
            modules: { ...DEFAULT_SETTINGS.modules, ...old.modules },
            goals: old.goals ?? (old.goal ? [old.goal] : DEFAULT_SETTINGS.goals),
          },
        };
      },
      migrate: (state) => state as State & Actions,
    },
  ),
);

/** Three months of realistic sample data, so every screen can be explored. */
function sampleData(): Omit<State, 'settings'> {
  const t = today();
  const logs: Record<ISODate, DayLog> = {};
  const starts = [-86, -57, -29, -1].map((n) => addDays(t, n));
  for (const s of starts) {
    const flows: Flow[] = ['medium', s === starts[starts.length - 1] ? 'heavy' : 'medium', 'medium', 'light', 'spotting'];
    flows.forEach((f, i) => {
      const d = addDays(s, i);
      if (d <= t) logs[d] = { flow: f, pain: i === 0 ? 3 : i === 1 ? 2 : 0, energy: i < 2 ? 2 : 3 };
    });
  }
  logs[addDays(t, -10)] = { energy: 4, mood: ['calm'], symptoms: ['bloating'] };
  logs[addDays(t, -4)] = { energy: 2, mood: ['irritable'], symptoms: ['cravings', 'headache'] };
  const workouts: Workout[] = [
    { id: uid(), date: addDays(t, -6), type: 'cardio', minutes: 35, intensity: 'moderate', done: true },
    { id: uid(), date: addDays(t, -4), type: 'yoga', minutes: 30, intensity: 'easy', done: true },
    { id: uid(), date: addDays(t, -2), type: 'strength', minutes: 45, intensity: 'hard', done: true },
    { id: uid(), date: addDays(t, 2), type: 'swimming', minutes: 40, intensity: 'moderate', done: false },
  ];
  const events: CalEvent[] = [
    { id: uid(), title: 'Dinner with Mia', date: addDays(t, 1), time: '19:30' },
    { id: uid(), title: 'Dentist', date: addDays(t, 4), time: '10:00' },
    { id: uid(), title: 'Weekend trip', date: addDays(t, 26) },
  ];
  const meals: Meal[] = [
    { id: uid(), date: t, slot: 'breakfast', name: 'Oats with berries', kcal: 380 },
    { id: uid(), date: t, slot: 'lunch', name: 'Lentil salad', kcal: 520 },
  ];
  return { logs, workouts, events, meals, supplements: [{ id: uid(), name: 'Vitamin D', time: '08:00' }] };
}
