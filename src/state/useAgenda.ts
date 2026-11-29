import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import type { ISODate } from '../lib/dates';
import { DeviceEvent, listEvents } from '../lib/deviceCalendar';
import { workoutIcon, workoutTitle } from '../lib/workoutTypes';
import { formatTime } from '../ui/TimeField';
import { useTheme } from '../ui/theme';
import { CalEvent, Workout, useStore } from './store';

type Common = { id: string; title: string; date: ISODate; time?: string; endTime?: string; color: string; icon: string };

export type AgendaItem =
  | (Common & { kind: 'event'; source: 'app' | 'device'; appEvent?: CalEvent; categoryName?: string })
  | (Common & { kind: 'workout'; workout: Workout });

/** "HH:MM" plus minutes, capped at 23:59. */
export function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Merged agenda: AllTrack events (with their category's icon and color),
 * phone-calendar events (when sync is on) and workouts. Phone events are
 * refreshed whenever the screen is focused.
 */
export function useAgenda(from: ISODate, to: ISODate) {
  const t = useTheme();
  const sync = useStore((s) => s.settings.syncDeviceCalendar);
  const events = useStore((s) => s.events);
  const workouts = useStore((s) => s.workouts);
  const categories = useStore((s) => s.settings.categories);
  const showWorkouts = useStore((s) => s.settings.tabs.workout);
  const [device, setDevice] = useState<DeviceEvent[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!sync) {
        setDevice([]);
        return;
      }
      let alive = true;
      listEvents(from, to)
        .then((e) => alive && setDevice(e))
        .catch(() => alive && setDevice([]));
      return () => {
        alive = false;
      };
    }, [sync, from, to]),
  );

  return useMemo(() => {
    const synced = new Set(events.map((e) => e.deviceEventId).filter(Boolean));
    const items: AgendaItem[] = [];
    for (const e of events) {
      if (e.date < from || e.date > to) continue;
      const c = categories.find((x) => x.id === e.categoryId);
      items.push({ kind: 'event', id: e.id, title: e.title, date: e.date, time: e.time, endTime: e.endTime, source: 'app', appEvent: e, color: c?.color ?? t.accent, icon: c?.icon ?? 'calendar', categoryName: c?.name });
    }
    for (const e of device) {
      if (synced.has(e.id)) continue;
      items.push({ kind: 'event', id: e.id, title: e.title, date: e.date, time: e.time, endTime: e.endTime, source: 'device', color: e.calendarColor ?? t.muted, icon: 'logo-apple' });
    }
    if (showWorkouts) {
      for (const w of workouts) {
        if (w.date < from || w.date > to) continue;
        items.push({ kind: 'workout', id: w.id, title: workoutTitle(w), date: w.date, time: w.time, endTime: w.time ? addMinutes(w.time, w.minutes) : undefined, workout: w, color: t.success, icon: workoutIcon(w.type) });
      }
    }
    const timeOf = (i: AgendaItem) => i.time ?? '00:00';
    items.sort((a, b) => (a.date + timeOf(a)).localeCompare(b.date + timeOf(b)));
    const byDate = (d: ISODate) => items.filter((i) => i.date === d);
    return { items, byDate, count: (d: ISODate) => byDate(d).length };
  }, [events, device, workouts, categories, showWorkouts, from, to, t]);
}

/** "18:30–20:00", "18:30" or "All day", in the user's time format. */
export function eventTimeLabel(i: { time?: string; endTime?: string }): string {
  if (!i.time) return 'All day';
  return i.endTime ? `${formatTime(i.time)}–${formatTime(i.endTime)}` : formatTime(i.time);
}
