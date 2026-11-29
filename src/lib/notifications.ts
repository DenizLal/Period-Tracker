/**
 * Local reminders: pill, supplements, daily check-in, period coming,
 * fertile window and planned workouts. Everything is rescheduled from
 * scratch whenever the relevant data changes, which keeps the logic simple
 * and avoids duplicate or orphaned reminders.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Prediction } from './cycle';
import { ISODate, addDays, formatRange, fromISO, today } from './dates';
import type { Settings, Supplement, Workout } from '../state/store';
import { workoutTitle } from './workoutTypes';

export const notificationsSupported = Platform.OS === 'ios' || Platform.OS === 'android';

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export async function requestPermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

const hm = (s: string) => {
  const [hour, minute] = s.split(':').map(Number);
  return { hour, minute };
};

function at(date: ISODate, time: string): Date {
  const d = fromISO(date);
  const { hour, minute } = hm(time);
  d.setHours(hour, minute, 0, 0);
  return d;
}

type Plan = {
  settings: Settings;
  supplements: Supplement[];
  predictions: Prediction[];
  fertileStart?: ISODate;
  workouts: Workout[];
};

export async function rescheduleAll(plan: Plan): Promise<void> {
  if (!notificationsSupported) return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const { settings } = plan;
  const jobs: Promise<string>[] = [];
  const daily = (title: string, body: string, time: string) =>
    jobs.push(Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, ...hm(time) } }));
  const once = (title: string, body: string, when: Date) => {
    if (when.getTime() > Date.now()) {
      jobs.push(Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when } }));
    }
  };

  if (settings.modules.pillReminder && settings.mode === 'hormonal') daily('Pill time 💊', 'Tap to mark it as taken.', settings.pillTime);
  if (settings.modules.supplements) for (const s of plan.supplements) daily(`Take your ${s.name}`, 'Supplement reminder', s.time);
  if (settings.checkInReminder) daily('How was today?', 'A 30-second check-in keeps your predictions accurate.', settings.checkInTime);

  const next = plan.predictions[0];
  if (settings.periodReminder && next) {
    once('Period may start soon', `Likely ${formatRange(next.earliest, next.latest)}. Pack supplies 🎒`, at(addDays(next.earliest, -2), '09:00'));
  }
  if (settings.modules.fertility && plan.fertileStart && settings.mode !== 'hormonal') {
    once('Fertile window starting (estimate)', 'High fertility over the next days. This is not birth control.', at(plan.fertileStart, '08:30'));
  }
  const t = today();
  for (const w of plan.workouts) {
    if (w.done || w.date < t) continue;
    // One hour before a timed workout, otherwise in the morning.
    const [h, m] = (w.time ?? '09:00').split(':').map(Number);
    const remindAt = w.time ? `${String(Math.max(0, h - 1)).padStart(2, '0')}:${String(m).padStart(2, '0')}` : '08:00';
    once('Workout today 💪', `${workoutTitle(w)}${w.time ? ` at ${w.time}` : ''} is planned for today.`, at(w.date, remindAt));
  }
  await Promise.all(jobs);
}
