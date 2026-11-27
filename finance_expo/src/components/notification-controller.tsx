import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { usePreferences } from '@/context/preferences-context';
import {
  cancelDailyReminder,
  cancelQuickAddShortcut,
  configureNotifications,
  enableQuickAddShortcut,
  initNotificationChannel,
  isQuickAddResponse,
  scheduleDailyReminder,
} from '@/services/notifications';

/**
 * Wires the Reminder and Notification Shortcut preferences to expo-notifications,
 * and routes quick-add notification taps into the Add screen.
 */
export function NotificationController() {
  const { settings } = usePreferences();
  const skipReminderSync = useRef(true);
  const skipShortcutSync = useRef(true);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    configureNotifications();
    void initNotificationChannel();

    const handle = (response: Notifications.NotificationResponse | null) => {
      if (response && isQuickAddResponse(response)) {
        router.push('/(tabs)/add');
      }
    };

    const subscription = Notifications.addNotificationResponseReceivedListener(handle);
    void Notifications.getLastNotificationResponseAsync().then(handle);

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (skipReminderSync.current) {
      skipReminderSync.current = false;
      return;
    }
    if (settings.reminders) void scheduleDailyReminder(settings.reminderTime);
    else void cancelDailyReminder();
  }, [settings.reminderTime, settings.reminders]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (skipShortcutSync.current) {
      skipShortcutSync.current = false;
      return;
    }
    if (settings.notificationShortcut) void enableQuickAddShortcut();
    else void cancelQuickAddShortcut();
  }, [settings.notificationShortcut]);

  return null;
}
