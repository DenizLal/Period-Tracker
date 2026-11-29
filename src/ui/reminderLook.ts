import type { ReminderKind } from '../lib/reminders';
import type { Theme } from './theme';
import type { IconName } from './components';

/** Icon and color for each kind of reminder, from the current theme. */
export function reminderLook(kind: ReminderKind, t: Theme): { icon: IconName; color: string } {
  if (kind === 'pill') return { icon: 'medical', color: t.phase.ovulation };
  if (kind === 'supplement') return { icon: 'leaf', color: t.success };
  return { icon: 'alarm', color: t.warning };
}
