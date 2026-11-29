/**
 * Keeps AllTrack and the phone's calendar (Apple Calendar) in step:
 * plans (and optionally workouts) made here are copied there, edits here
 * update the copy, and edits made in Apple Calendar come back here.
 */
import { DeviceEvent, deleteEvent, saveToDevice } from '../lib/deviceCalendar';
import { workoutTitle } from '../lib/workoutTypes';
import { useStore } from './store';

/** Items just sent to the phone; ignore the phone's (older) copy for a moment. */
/** "HH:MM" plus minutes, capped at 23:59 (same as in useAgenda, kept here to avoid an import cycle). */
function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

const recentlyPushed = new Map<string, number>();
const mark = (id: string) => recentlyPushed.set(id, Date.now());
const fresh = (id: string) => Date.now() - (recentlyPushed.get(id) ?? 0) < 30_000;

export async function pushEvent(id: string): Promise<void> {
  const s = useStore.getState();
  const ev = s.events.find((e) => e.id === id);
  if (!s.settings.syncDeviceCalendar || !ev) return;
  mark(id);
  const deviceEventId = await saveToDevice(s.settings.deviceCalendarId, ev);
  if (deviceEventId && deviceEventId !== ev.deviceEventId) useStore.getState().updateEvent(id, { deviceEventId });
}

export async function pushWorkout(id: string): Promise<void> {
  const s = useStore.getState();
  const w = s.workouts.find((x) => x.id === id);
  if (!s.settings.syncDeviceCalendar || !s.settings.syncWorkoutsToDevice || !w) return;
  const deviceEventId = await saveToDevice(s.settings.deviceCalendarId, {
    title: `${workoutTitle(w)} 💪`,
    date: w.date,
    time: w.time,
    endTime: w.time ? addMinutes(w.time, w.minutes) : undefined,
    deviceEventId: w.deviceEventId,
  });
  if (deviceEventId && deviceEventId !== w.deviceEventId) useStore.getState().updateWorkout(id, { deviceEventId });
}

export function removeFromDevice(deviceEventId?: string) {
  if (deviceEventId && useStore.getState().settings.syncDeviceCalendar) deleteEvent(deviceEventId).catch(() => {});
}

/** Copies every plan (and workout, if chosen) that is not on the phone yet. Returns how many. */
export async function exportAll(): Promise<number> {
  const s = useStore.getState();
  const events = s.events.filter((e) => !e.deviceEventId);
  const workouts = s.settings.syncWorkoutsToDevice ? s.workouts.filter((w) => !w.deviceEventId) : [];
  for (const e of events) await pushEvent(e.id).catch(() => {});
  for (const w of workouts) await pushWorkout(w.id).catch(() => {});
  return events.length + workouts.length;
}

/** Takes over changes made in Apple Calendar to plans that came from AllTrack. */
export function pullChanges(device: DeviceEvent[]) {
  const s = useStore.getState();
  const byId = new Map(device.map((d) => [d.id, d]));
  for (const e of s.events) {
    const d = e.deviceEventId ? byId.get(e.deviceEventId) : undefined;
    if (!d || fresh(e.id)) continue;
    const changed = d.title !== e.title || d.date !== e.date || d.time !== e.time || (d.endTime ?? undefined) !== (e.endTime ?? (e.time ? addMinutes(e.time, 60) : undefined));
    if (changed) s.updateEvent(e.id, { title: d.title, date: d.date, time: d.time, endTime: d.endTime });
  }
}
