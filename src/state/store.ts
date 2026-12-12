import type { SleepSession } from '../lib/sleep';
import { cloudEnabled, cloudStorage } from './cloud';
import { Reminder, doneKey, pruneDone } from '../lib/reminders';
import { Lang, isLang } from '../i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CycleMode } from '../lib/cycle';
import { DateOrder, ISODate, addDays, dateOrderForRegion, today } from '../lib/dates';
import type { NutritionProfile } from '../lib/nutrition';
import type { Flow } from '../lib/periods';
import type { Goal } from '../lib/tips';

export type TabKey = 'calendar' | 'health' | 'workout' | 'food' | 'reminders' | 'sleep' | 'insights';

export type DayLog = {
  restDay?: boolean;
  symptomFree?: boolean;
  noBleeding?: boolean;
  flow?: Flow;
  /** 0 = none … 4 = severe */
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

/** A kind of plan (Work, Friends, Shopping…) with its own icon and color. */
export type EventCategory = { id: string; name: string; icon: string; color: string };

export const DEFAULT_CATEGORIES: EventCategory[] = [
  { id: 'work', name: 'Work', icon: 'briefcase', color: '#4A7BD0' },
  { id: 'friends', name: 'Friends', icon: 'people', color: '#E0679A' },
  { id: 'shopping', name: 'Shopping', icon: 'cart', color: '#E59A3A' },
  { id: 'personal', name: 'Personal', icon: 'person', color: '#8E6BD6' },
  { id: 'health', name: 'Health & doctor', icon: 'medkit', color: '#D9546C' },
  { id: 'family', name: 'Family', icon: 'home', color: '#3E9B74' },
  { id: 'travel', name: 'Travel', icon: 'airplane', color: '#2BA3B4' },
  { id: 'study', name: 'Study', icon: 'school', color: '#5C6BC0' },
];

export type CalEvent = {
  id: string;
  title: string;
  date: ISODate;
  /** "HH:MM", or undefined for all-day */
  time?: string;
  /** Optional end time "HH:MM" */
  endTime?: string;
  categoryId?: string;
  note?: string;
  /** Id of the copy in the phone's calendar, when synced */
  deviceEventId?: string;
};

/** Built-in workout types; users can add their own names too. */
export const WORKOUT_TYPES = ['cardio', 'strength', 'yoga', 'stretching', 'swimming', 'walking', 'running', 'cycling', 'pilates', 'hiit', 'dance'] as const;

export type Exercise = { name: string; sets?: number; reps?: number; kg?: number };

export type Workout = {
  id: string;
  date: ISODate;
  /** A built-in type key or a custom type name */
  type: string;
  minutes: number;
  intensity: 'easy' | 'moderate' | 'hard';
  done: boolean;
  /** Optional start time "HH:MM" */
  time?: string;
  note?: string;
  distanceKm?: number;
  kcal?: number;
  avgHeartRate?: number;
  /** Perceived effort 1–10 */
  effort?: number;
  exercises?: Exercise[];
  /** Id of the copy in the phone's calendar, when workouts are synced */
  deviceEventId?: string;
};

export type Meal = {
  id: string;
  date: ISODate;
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  kcal?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
};

/** A line on the to-do list or the shopping list. */
export type ListItem = { id: string; title: string; done: boolean };
export type ListKey = 'todos' | 'shopping';

/** Old supplement format (before reminders); only read when migrating. */
export type Supplement = { id: string; name: string; time: string };

export type Settings = {
  onboarded: boolean;
  male?: boolean;
  customMoods: string[];
  customSymptoms: string[];
  customWorkoutTypes: string[];
  categories: EventCategory[];
  /** 06.11.2026 or 11/06/2026 */
  dateOrder: DateOrder;
  /** Set once the user opened the cycle-ring explanation; until then the "?" glows. */
  seenRingHelp?: boolean;
  /** Show cycle colours in the Calendar tab (default on). */
  calendarShowCycle?: boolean;
  /** Show reminders in the Calendar tab (default off). */
  calendarShowReminders?: boolean;
  /** Look of the app; see src/ui/theme.ts */
  theme: 'plum' | 'aura' | 'glow' | 'pinkglass' | 'plumglass';
  sleepGoal?: number;
  tabs: Record<TabKey, boolean>;
  mode: CycleMode;
  lastPillDate?: ISODate;
  birthYear?: number;
  /** One or more fitness goals; workout suggestions rotate between them. */
  goals: Goal[];
  /** Calorie & protein plan answers; undefined until set up. */
  nutrition?: NutritionProfile;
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
  /** Phone calendar that AllTrack saves to (default: the phone's default calendar). */
  deviceCalendarId?: string;
  /** Phone calendars not shown in AllTrack. */
  hiddenDeviceCalendars?: string[];
  /** App language; defaults to the phone's language when supported. */
  language?: Lang;
  /** Name put on feedback messages (remembered for next time). */
  feedbackName?: string;
  /** Also save workouts to the phone calendar. */
  syncWorkoutsToDevice?: boolean;
};

function detectLanguage(): Lang {
  try {
    const code = getLocales()[0]?.languageCode;
    return isLang(code) ? code : 'en';
  } catch {
    return 'en';
  }
}

function detectDateOrder(): DateOrder {
  try {
    return dateOrderForRegion(getLocales()[0]?.regionCode);
  } catch {
    return 'dmy';
  }
}

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  dateOrder: detectDateOrder(),
  language: detectLanguage(),
  theme: 'aura',
  customMoods: [],
  customSymptoms: [],
  customWorkoutTypes: [],
  categories: DEFAULT_CATEGORIES,
  tabs: { calendar: true, health: true, workout: true, food: true, reminders: true, sleep: true, insights: true },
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

/** The step-by-step tour shown on first launch, with practice data. */
export type GuideMetrics = { moods: number; events: number; workouts: number; meals: number };
export type Guide = { active: boolean; step: number; done: boolean; /** Panel folded down to a small pill */ minimized?: boolean; /** Counts when the current step began */ baseline?: GuideMetrics };

/** What the tour watches to see whether the user tried a step. */
export function guideMetrics(s: Pick<UserData, 'logs' | 'events' | 'workouts' | 'meals'>): GuideMetrics {
  return { moods: s.logs[today()]?.mood?.length ?? 0, events: s.events.filter(item => item.date === today()).length, workouts: s.workouts.filter(item => item.date === today()).length, meals: s.meals.length };
}

type UserData = {
  settings: Settings;
  logs: Record<ISODate, DayLog>;
  events: CalEvent[];
  sessions: SleepSession[];
  workouts: Workout[];
  meals: Meal[];
  reminders: Reminder[];
  todos: ListItem[];
  shopping: ListItem[];
};

type State = UserData & {
  guide: Guide;
  /** The user's real data, put aside while the tour shows practice data. */
  guideBackup?: UserData;
};

type Actions = {
  updateSettings: (patch: Partial<Settings>) => void;
  updateModules: (patch: Partial<Settings['modules']>) => void;
  saveSession: (entry: SleepSession) => void;
  deleteSession: (id: string) => void;
  setTab: (tab: TabKey, on: boolean) => void;
  updateLog: (date: ISODate, patch: Partial<DayLog>) => void;
  toggleInList: (date: ISODate, key: 'mood' | 'symptoms' | 'supplementsTaken', value: string) => void;
  addEvent: (e: Omit<CalEvent, 'id'>) => CalEvent;
  updateEvent: (id: string, patch: Partial<CalEvent>) => void;
  removeEvent: (id: string) => void;
  addWorkout: (w: Omit<Workout, 'id'>) => Workout;
  updateWorkout: (id: string, patch: Partial<Workout>) => void;
  removeWorkout: (id: string) => void;
  addMeal: (m: Omit<Meal, 'id'>) => void;
  removeMeal: (id: string) => void;
  addReminder: (r: Omit<Reminder, 'id'>) => void;
  updateReminder: (id: string, patch: Partial<Reminder>) => void;
  removeReminder: (id: string) => void;
  /** Marks one time of a reminder as taken/done on a date (or undoes it). */
  toggleReminderDone: (id: string, date: ISODate, time: string) => void;
  addListItem: (list: ListKey, title: string) => void;
  toggleListItem: (list: ListKey, id: string) => void;
  removeListItem: (list: ListKey, id: string) => void;
  clearDone: (list: ListKey) => void;
  saveCategory: (c: EventCategory) => void;
  removeCategory: (id: string) => void;
  /** Starts the tour with practice data. */
  startGuide: () => void;
  setGuideStep: (step: number) => void;
  setGuideMinimized: (minimized: boolean) => void;
  /** Ends the tour: deletes all practice data and opens the real setup. */
  finishGuide: () => void;
  resetAll: () => void;
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const initial: State = {
  settings: DEFAULT_SETTINGS,
  logs: {},
  events: [],
  sessions: [],
  workouts: [],
  meals: [],
  reminders: [],
  todos: [],
  shopping: [],
  guide: { active: false, step: 0, done: false },
};

/** Storage key. Bumped to start fresh with this version (old test data is discarded). */
const STORAGE_KEY = 'alltrack-v3';
AsyncStorage.multiRemove(['alltrack-v1', 'alltrack-v2']).catch(() => {});

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      updateModules: (patch) => set((s) => ({ settings: { ...s.settings, modules: { ...s.settings.modules, ...patch } } })),
      saveSession: (entry) => set(s => ({ sessions: [...s.sessions.filter(x => x.id !== entry.id), entry] })),
      deleteSession: (id) => set(s => ({ sessions: s.sessions.filter(x => x.id !== id) })),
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
        get().updateLog(date, { [key]: next, ...(key === 'symptoms' ? { symptomFree: undefined } : {}) });
      },
      addEvent: (e) => {
        const ev = { ...e, id: uid() };
        set((s) => ({ events: [...s.events, ev] }));
        return ev;
      },
      updateEvent: (id, patch) => set((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      removeEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),
      addWorkout: (w) => {
        const wk = { ...w, id: uid() };
        set((s) => ({ workouts: [...s.workouts, wk] }));
        return wk;
      },
      updateWorkout: (id, patch) => set((s) => ({ workouts: s.workouts.map((w) => (w.id === id ? { ...w, ...patch } : w)) })),
      removeWorkout: (id) => set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) })),
      addMeal: (m) => set((s) => ({ meals: [...s.meals, { ...m, id: uid() }] })),
      removeMeal: (id) => set((s) => ({ meals: s.meals.filter((m) => m.id !== id) })),
      addReminder: (r) => set((s) => ({ reminders: [...s.reminders, { ...r, id: uid() }] })),
      updateReminder: (id, patch) => set((s) => ({ reminders: s.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      removeReminder: (id) => set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) })),
      toggleReminderDone: (id, date, time) =>
        set((s) => ({
          reminders: s.reminders.map((r) => {
            if (r.id !== id) return r;
            const key = doneKey(date, time);
            const done = r.done?.includes(key) ? r.done.filter((k) => k !== key) : [...(pruneDone(r.done, today()) ?? []), key];
            return { ...r, done };
          }),
        })),
      addListItem: (list, title) => set((s) => ({ [list]: [...s[list], { id: uid(), title, done: false }] })),
      toggleListItem: (list, id) => set((s) => ({ [list]: s[list].map((x) => (x.id === id ? { ...x, done: !x.done } : x)) })),
      removeListItem: (list, id) => set((s) => ({ [list]: s[list].filter((x) => x.id !== id) })),
      clearDone: (list) => set((s) => ({ [list]: s[list].filter((x) => !x.done) })),
      saveCategory: (c) =>
        set((s) => {
          const exists = s.settings.categories.some((x) => x.id === c.id);
          const categories = exists ? s.settings.categories.map((x) => (x.id === c.id ? c : x)) : [...s.settings.categories, c];
          return { settings: { ...s.settings, categories } };
        }),
      removeCategory: (id) =>
        set((s) => ({
          settings: { ...s.settings, categories: s.settings.categories.filter((c) => c.id !== id) },
          events: s.events.map((e) => (e.categoryId === id ? { ...e, categoryId: undefined } : e)),
        })),
      startGuide: () =>
        set((s) => ({
          // Keep the user's real data safe if the tour is replayed later.
          guideBackup: s.settings.onboarded ? { sessions: s.sessions, settings: s.settings, logs: s.logs, events: s.events, workouts: s.workouts, meals: s.meals, reminders: s.reminders, todos: s.todos, shopping: s.shopping } : undefined,
          ...practiceData(s.settings.male),
          settings: { ...DEFAULT_SETTINGS, male: s.settings.male, tabs: { ...DEFAULT_SETTINGS.tabs, health: !s.settings.male }, calendarShowCycle: !s.settings.male, periodReminder: !s.settings.male && DEFAULT_SETTINGS.periodReminder, dateOrder: s.settings.dateOrder, theme: s.settings.theme, language: s.settings.language, onboarded: true, nutrition: s.settings.male ? { ...PRACTICE_NUTRITION, sex: 'male' } : PRACTICE_NUTRITION },
          guide: { active: true, step: 0, done: false, baseline: undefined },
        })),
      setGuideStep: (step) => set((s) => ({ guide: { ...s.guide, step, minimized: false, baseline: guideMetrics(s) } })),
      setGuideMinimized: (minimized) => set((s) => ({ guide: { ...s.guide, minimized } })),
      finishGuide: () =>
        set((s) => ({
          // Practice data is thrown away; real data comes back, or setup starts fresh.
          ...(s.guideBackup ?? { ...initial, settings: { ...DEFAULT_SETTINGS, male: s.settings.male, tabs: { ...DEFAULT_SETTINGS.tabs, health: !s.settings.male }, calendarShowCycle: !s.settings.male, periodReminder: !s.settings.male && DEFAULT_SETTINGS.periodReminder, dateOrder: s.settings.dateOrder, theme: s.settings.theme, language: s.settings.language } }),
          ...(s.guideBackup && { settings: { ...s.guideBackup.settings, tabs: { ...DEFAULT_SETTINGS.tabs, ...s.guideBackup.settings.tabs } } }),
          sessions: s.guideBackup?.sessions ?? [],
          guideBackup: undefined,
          guide: { active: false, step: 0, done: true },
        })),
      resetAll: () => set((s) => ({ ...initial, guide: { ...initial.guide, done: s.guide.done } })),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => cloudEnabled ? cloudStorage : AsyncStorage),
      version: 1,
      // Fill in settings added in newer versions so existing users get sensible defaults.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State> & { supplements?: Supplement[] };
        const old: Partial<Settings> = p.settings ?? {};
        const { supplements, ...rest } = p;
        return {
          ...current,
          ...rest,
          reminders: p.reminders ?? migrateReminders(supplements ?? [], old),
          todos: p.todos ?? [],
          shopping: p.shopping ?? [],
          guide: { ...initial.guide, ...p.guide },
          settings: {
            ...DEFAULT_SETTINGS,
            ...old,
            tabs: { ...DEFAULT_SETTINGS.tabs, ...old.tabs },
            modules: { ...DEFAULT_SETTINGS.modules, ...old.modules },
            // Looks that were removed (Classic, Aura Orbs) fall back to Soft Aura.
            theme: (['plum', 'aura', 'glow', 'pinkglass', 'plumglass'] as string[]).includes(old.theme ?? '') ? old.theme! : 'aura',
          },
        };
      },
    },
  ),
);

/** Supplements and the pill reminder from older versions become reminders. */
function migrateReminders(supplements: Supplement[], old: Partial<Settings>): Reminder[] {
  const start = today();
  const out: Reminder[] = supplements.map((x) => ({ id: x.id, title: x.name, kind: 'supplement', times: [x.time], repeat: 'daily', start, notify: !!old.modules?.supplements }));
  if (old.mode === 'hormonal' && old.modules?.pillReminder) out.push(pillReminder(old.pillTime ?? '09:00'));
  return out;
}

/** The daily birth-control pill reminder added when you choose "hormonal birth control". */
export function pillReminder(time = '09:00'): Reminder {
  return { id: uid(), title: 'Birth control pill', kind: 'pill', times: [time], repeat: 'daily', start: today(), notify: true };
}

const PRACTICE_NUTRITION: NutritionProfile = { sex: 'female', age: 30, heightCm: 168, weightKg: 68, activity: 'light', goal: 'lose', pace: 0.5, addExercise: true, lutealFlex: true };

/** Realistic practice data for the guided tour. Deleted when the tour ends. */
function practiceData(male = false): Omit<State, 'settings' | 'guide'> {
  const t = today();
  const logs: Record<ISODate, DayLog> = {};
  for (const start of male ? [] : [-79, -51, -22]) {
    const s = addDays(t, start);
    // Only one heavy day in total, so the tour doesn't show a heavy-bleeding warning.
    const flows: Flow[] = ['medium', start === -22 ? 'heavy' : 'medium', 'medium', 'light', 'spotting'];
    flows.forEach((f, i) => (logs[addDays(s, i)] = { flow: f, pain: i === 0 ? 2 : 0, energy: i < 2 ? 2 : 3 }));
  }
  logs[addDays(t, -3)] = { energy: 4, mood: ['Motivated'], symptoms: [] };
  logs[addDays(t, -1)] = { energy: 3, mood: ['Calm'], symptoms: ['Bloating'] };
  const workouts: Workout[] = [
    { id: uid(), date: addDays(t, -3), time: '07:30', type: 'running', minutes: 32, intensity: 'moderate', done: true, distanceKm: 5.2, kcal: 310 },
    { id: uid(), date: addDays(t, -1), time: '18:00', type: 'strength', minutes: 45, intensity: 'hard', done: true, exercises: [{ name: 'Squats', sets: 3, reps: 10, kg: 40 }] },
    { id: uid(), date: addDays(t, 2), time: '18:30', type: 'yoga', minutes: 60, intensity: 'easy', done: false },
  ];
  const events: CalEvent[] = [
    { id: uid(), title: 'Team meeting', date: addDays(t, 1), time: '10:00', endTime: '11:00', categoryId: 'work' },
    { id: uid(), title: 'Groceries', date: addDays(t, 1), time: '17:30', endTime: '18:15', categoryId: 'shopping' },
    { id: uid(), title: 'Dinner with Mia', date: addDays(t, 3), time: '19:30', endTime: '22:00', categoryId: 'friends' },
    { id: uid(), title: 'Dentist', date: addDays(t, 4), time: '09:00', endTime: '09:45', categoryId: 'health' },
  ];
  const meals: Meal[] = [
    { id: uid(), date: t, slot: 'breakfast', name: 'Greek yogurt with berries', kcal: 320, protein: 22, carbs: 35, fat: 9 },
    { id: uid(), date: t, slot: 'lunch', name: 'Chicken & lentil salad', kcal: 540, protein: 42, carbs: 45, fat: 18 },
  ];
  const reminders: Reminder[] = [
    { id: uid(), title: 'Vitamin D', kind: 'supplement', times: ['08:00'], repeat: 'daily', start: addDays(t, -10), note: '1 capsule', notify: false, done: [doneKey(addDays(t, -1), '08:00')] },
    { id: uid(), title: 'Iron', kind: 'supplement', times: ['20:00'], repeat: 'weekdays', weekdays: [1, 3, 5], start: addDays(t, -10), notify: false },
  ];
  const todos: ListItem[] = [
    { id: uid(), title: 'Book dentist appointment', done: false },
    { id: uid(), title: 'Call mum', done: true },
  ];
  const shopping: ListItem[] = [
    { id: uid(), title: 'Spinach', done: false },
    { id: uid(), title: 'Greek yogurt', done: false },
    { id: uid(), title: 'Lentils', done: true },
  ];
  return { sessions: [], logs, workouts, events, meals, reminders, todos, shopping };
}
