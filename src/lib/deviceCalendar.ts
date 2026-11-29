/**
 * Two-way bridge to the phone's calendar (Apple Calendar / iCloud, and
 * whatever accounts the phone has). It uses the legacy expo-calendar API
 * because the newer object API isn't available in Expo Go yet.
 */
import * as Calendar from 'expo-calendar/legacy';
import { Platform } from 'react-native';
import { ISODate, addDays, fromISO, toISO } from './dates';

export type DeviceEvent = { id: string; title: string; date: ISODate; time?: string; endTime?: string; calendarColor?: string };

export const deviceCalendarSupported = Platform.OS === 'ios' || Platform.OS === 'android';

export async function requestAccess(): Promise<boolean> {
  if (!deviceCalendarSupported) return false;
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  return status === 'granted';
}

export async function hasAccess(): Promise<boolean> {
  if (!deviceCalendarSupported) return false;
  const { status } = await Calendar.getCalendarPermissionsAsync();
  return status === 'granted';
}

/** Calendar that new AllTrack events are written to. */
export async function defaultCalendarId(): Promise<string | undefined> {
  if (Platform.OS === 'ios') {
    const c = await Calendar.getDefaultCalendarAsync();
    return c.id;
  }
  const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  return (cals.find((c) => c.isPrimary && c.allowsModifications) ?? cals.find((c) => c.allowsModifications))?.id;
}

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export async function listEvents(from: ISODate, to: ISODate): Promise<DeviceEvent[]> {
  if (!(await hasAccess())) return [];
  const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  if (!cals.length) return [];
  const start = fromISO(from);
  start.setHours(0, 0, 0, 0);
  const end = fromISO(addDays(to, 1));
  end.setHours(0, 0, 0, 0);
  const events = await Calendar.getEventsAsync(cals.map((c) => c.id), start, end);
  const color = new Map(cals.map((c) => [c.id, c.color]));
  return events.map((e) => {
    const s = new Date(e.startDate);
    const en = new Date(e.endDate);
    const sameDay = toISO(en) === toISO(s);
    return { id: e.id, title: e.title, date: toISO(s), time: e.allDay ? undefined : hhmm(s), endTime: e.allDay || !sameDay ? undefined : hhmm(en), calendarColor: color.get(e.calendarId) };
  });
}

export async function createEvent(calendarId: string, ev: { title: string; date: ISODate; time?: string; endTime?: string }): Promise<string> {
  const start = fromISO(ev.date);
  let end: Date;
  if (ev.time) {
    const [h, m] = ev.time.split(':').map(Number);
    start.setHours(h, m, 0, 0);
    end = new Date(start.getTime() + 60 * 60 * 1000);
    if (ev.endTime) {
      const [eh, em] = ev.endTime.split(':').map(Number);
      end = new Date(start);
      end.setHours(eh, em, 0, 0);
    }
  } else {
    start.setHours(0, 0, 0, 0);
    end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  }
  return Calendar.createEventAsync(calendarId, {
    title: ev.title,
    startDate: start,
    endDate: end,
    allDay: !ev.time,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
}

export async function deleteEvent(id: string): Promise<void> {
  await Calendar.deleteEventAsync(id);
}
