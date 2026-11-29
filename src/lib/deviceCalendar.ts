/**
 * Two-way bridge to the phone's calendar (Apple Calendar / iCloud, and
 * whatever accounts the phone has). It uses the legacy expo-calendar API
 * because the newer object API isn't available in Expo Go yet.
 */
import * as Calendar from 'expo-calendar/legacy';
import { Platform } from 'react-native';
import { ISODate, addDays, fromISO, toISO } from './dates';

export type DeviceEvent = { id: string; title: string; date: ISODate; time?: string; endTime?: string; calendarColor?: string; calendarId?: string };
export type DeviceCalendar = { id: string; title: string; color?: string; source?: string; writable: boolean };
type EventData = { title: string; date: ISODate; time?: string; endTime?: string; note?: string };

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

/** All calendars on the phone (iCloud, Google, work accounts …). */
export async function listCalendars(): Promise<DeviceCalendar[]> {
  if (!(await hasAccess())) return [];
  const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  return cals
    .map((c) => ({ id: c.id, title: c.title, color: c.color, source: c.source?.name, writable: !!c.allowsModifications }))
    .sort((a, b) => (a.source ?? '').localeCompare(b.source ?? '') || a.title.localeCompare(b.title));
}

/** Events from the phone's calendars, except the ones you chose to hide. */
export async function listEvents(from: ISODate, to: ISODate, hidden: string[] = []): Promise<DeviceEvent[]> {
  if (!(await hasAccess())) return [];
  const cals = (await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)).filter((c) => !hidden.includes(c.id));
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
    return { id: e.id, title: e.title, date: toISO(s), time: e.allDay ? undefined : hhmm(s), endTime: e.allDay || !sameDay ? undefined : hhmm(en), calendarColor: color.get(e.calendarId), calendarId: e.calendarId };
  });
}

function toDetails(ev: EventData) {
  const start = fromISO(ev.date);
  let end: Date;
  if (ev.time) {
    const [h, m] = ev.time.split(':').map(Number);
    start.setHours(h, m, 0, 0);
    end = new Date(start.getTime() + 60 * 60 * 1000);
    if (ev.endTime && ev.endTime > ev.time) {
      const [eh, em] = ev.endTime.split(':').map(Number);
      end = new Date(start);
      end.setHours(eh, em, 0, 0);
    }
  } else {
    start.setHours(0, 0, 0, 0);
    end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  }
  return { title: ev.title, notes: ev.note, startDate: start, endDate: end, allDay: !ev.time, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
}

export async function createEvent(calendarId: string, ev: EventData): Promise<string> {
  return Calendar.createEventAsync(calendarId, toDetails(ev));
}

/**
 * Creates the phone copy of an AllTrack item, or updates it when it already
 * exists. If the copy was deleted in Apple Calendar, a new one is made.
 */
export async function saveToDevice(calendarId: string | undefined, ev: EventData & { deviceEventId?: string }): Promise<string | undefined> {
  if (!deviceCalendarSupported || !(await hasAccess())) return ev.deviceEventId;
  if (ev.deviceEventId) {
    try {
      await Calendar.updateEventAsync(ev.deviceEventId, toDetails(ev));
      return ev.deviceEventId;
    } catch {
      // Gone from the phone: fall through and create it again.
    }
  }
  const id = calendarId ?? (await defaultCalendarId());
  return id ? createEvent(id, ev) : undefined;
}

export async function deleteEvent(id: string): Promise<void> {
  await Calendar.deleteEventAsync(id);
}
