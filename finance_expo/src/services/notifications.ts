import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const REMINDER_ID = 'daily-reminder';
const SHORTCUT_ID = 'quick-add-shortcut';

/** Shapes how notifications appear while the app is foregrounded. */
export function configureNotifications() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function initNotificationChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Money Tracker reminders',
      importance: AndroidImportance.DEFAULT,
    });
  } catch {
    // Channel setup is best-effort.
  }
}

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function scheduleDailyReminder(time: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const granted = await ensurePermission();
  if (!granted) return false;
  const [rawHour, rawMinute] = time.split(':').map((value) => Number(value));
  const hour = Number.isFinite(rawHour) ? rawHour : 20;
  const minute = Number.isFinite(rawMinute) ? rawMinute : 0;
  try {
    await cancelDailyReminder();
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: {
        title: 'Money Tracker',
        body: "Don't forget to log today's income and expenses.",
        data: { action: 'quick-add' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelDailyReminder(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});
}

export async function enableQuickAddShortcut(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const granted = await ensurePermission();
  if (!granted) return false;
  try {
    await cancelQuickAddShortcut();
    await Notifications.scheduleNotificationAsync({
      identifier: SHORTCUT_ID,
      content: {
        title: 'Add a transaction',
        body: 'Tap to quickly record a new income or expense.',
        data: { action: 'quick-add' },
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelQuickAddShortcut(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(SHORTCUT_ID).catch(() => {});
}

/** Whether a notification response should open the quick-add flow. */
export function isQuickAddResponse(response: Notifications.NotificationResponse) {
  return response.notification.request.content.data?.action === 'quick-add';
}
