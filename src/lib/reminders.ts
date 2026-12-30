import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { toDayKey } from './dates';
import type { Goal } from './goals';
import { planReminders } from './reminderPlan';

/** Reminders are scheduled on the device itself. The web build is only a preview without them. */
export const remindersSupported = Platform.OS !== 'web';
const CHANNEL = 'check-ins';

export function setUpReminders(): void {
  if (!remindersSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

const isAllowed = (p: Notifications.NotificationPermissionsStatus) =>
  // eslint-disable-next-line import/namespace -- a real export the plugin cannot see
  p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

export async function remindersAllowed(): Promise<boolean> {
  if (!remindersSupported) return true;
  return isAllowed(await Notifications.getPermissionsAsync());
}

export async function askForReminders(): Promise<boolean> {
  if (!remindersSupported) return true;
  await ensureChannel(); // Android 13+ only asks once a channel exists
  if (await remindersAllowed()) return true;
  return isAllowed(
    await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    }),
  );
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Check-in reminders',
    // eslint-disable-next-line import/namespace -- a real export the plugin cannot see
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

let running: Promise<void> | null = null;
let queued: Goal[] | null = null;

/** Replaces everything scheduled with the current plan. Overlapping calls collapse into the last. */
export function syncReminders(goals: Goal[]): Promise<void> {
  if (!remindersSupported) return Promise.resolve();
  queued = goals;
  running ??= (async () => {
    try {
      while (queued) {
        const next: Goal[] = queued;
        queued = null;
        await replaceAll(next);
      }
    } finally {
      running = null;
    }
  })();
  return running;
}

async function replaceAll(goals: Goal[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!(await remindersAllowed())) return;
  await ensureChannel();
  const now = new Date();
  for (const reminder of planReminders(goals, now, toDayKey(now))) {
    if (queued) return; // a newer plan is waiting
    await Notifications.scheduleNotificationAsync({
      content: {
        title: reminder.title,
        body: reminder.body,
        sound: true,
        data: { goalId: reminder.goalIds.length === 1 ? reminder.goalIds[0] : null },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.at,
        channelId: CHANNEL,
      },
    });
  }
}

/** Clears delivered reminders once the app is open. */
export async function clearDelivered(): Promise<void> {
  if (remindersSupported) await Notifications.dismissAllNotificationsAsync();
}
