import { create } from 'zustand';

/** Short-lived UI signals that are not saved (e.g. "Calendar tab tapped again"). */
type UiState = {
  /** Increases when the Calendar tab is tapped while already open, to jump back to the month view. */
  calendarReset: number;
  resetCalendar: () => void;
  /** Same for the Today tab: jump back to today. */
  todayReset: number;
  resetToday: () => void;
};

export const useUi = create<UiState>()((set) => ({
  calendarReset: 0,
  resetCalendar: () => set((s) => ({ calendarReset: s.calendarReset + 1 })),
  todayReset: 0,
  resetToday: () => set((s) => ({ todayReset: s.todayReset + 1 })),
}));
