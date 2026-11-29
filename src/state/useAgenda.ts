import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import type { ISODate } from '../lib/dates';
import { DeviceEvent, listEvents } from '../lib/deviceCalendar';
import { CalEvent, Workout, useStore } from './store';

export type AgendaItem =
  | { kind: 'event'; id: string; title: string; date: ISODate; time?: string; source: 'app' | 'device'; color?: string; appEvent?: CalEvent }
  | { kind: 'workout'; id: string; title: string; date: ISODate; workout: Workout };

/**
 * Merged agenda: AllTrack events, phone-calendar events (when sync is on)
 * and planned workouts. Phone events are refreshed whenever the screen is focused.
 */
export function useAgenda(from: ISODate, to: ISODate) {
  const sync = useStore((s) => s.settings.syncDeviceCalendar);
  const events = useStore((s) => s.events);
  const workouts = useStore((s) => s.workouts);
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
    }, [sync, from, to, events.length]),
  );

  return useMemo(() => {
    const synced = new Set(events.map((e) => e.deviceEventId).filter(Boolean));
    const items: AgendaItem[] = [
      ...events.filter((e) => e.date >= from && e.date <= to).map((e) => ({ kind: 'event' as const, id: e.id, title: e.title, date: e.date, time: e.time, source: 'app' as const, appEvent: e })),
      ...device.filter((e) => !synced.has(e.id)).map((e) => ({ kind: 'event' as const, id: e.id, title: e.title, date: e.date, time: e.time, source: 'device' as const, color: e.calendarColor })),
    ];
    if (showWorkouts) {
      for (const w of workouts) {
        if (w.date >= from && w.date <= to) items.push({ kind: 'workout', id: w.id, title: `${w.minutes} min ${w.type}`, date: w.date, workout: w });
      }
    }
    const timeOf = (i: AgendaItem) => (i.kind === 'event' ? i.time ?? '00:00' : '07:00');
    items.sort((a, b) => (a.date + timeOf(a)).localeCompare(b.date + timeOf(b)));
    const byDate = (d: ISODate) => items.filter((i) => i.date === d);
    return { items, byDate, count: (d: ISODate) => byDate(d).length };
  }, [events, device, workouts, showWorkouts, from, to]);
}
