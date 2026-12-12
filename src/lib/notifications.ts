import { Platform } from 'react-native';
import { readJson, writeJson } from './storage';
import type { Todo } from '../types';

const NOTIF_MAP_KEY = '@ts_todo_notifications_v1';

let cachedNotifications: any | null | undefined;
let handlerConfigured = false;

function isExpoGo(): boolean {
  try {
    const ConstantsModule = require('expo-constants');
    const Constants = ConstantsModule?.default ?? ConstantsModule;
    return (
      Constants?.executionEnvironment === 'storeClient' ||
      Constants?.appOwnership === 'expo'
    );
  } catch {
    return false;
  }
}

function getNotificationsModule(): any | null {
  if (cachedNotifications !== undefined) return cachedNotifications;
  if (Platform.OS === 'web' || isExpoGo()) {
    cachedNotifications = null;
    return null;
  }
  try {
    const mod = require('expo-notifications');
    if (!handlerConfigured && mod?.setNotificationHandler) {
      mod.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      handlerConfigured = true;
    }
    cachedNotifications = mod;
    return mod;
  } catch {
    cachedNotifications = null;
    return null;
  }
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  const Notifications = getNotificationsModule();
  if (!Notifications) return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

function parseReminderDate(dueDate?: string, timeStr?: string): Date | null {
  if (!dueDate) return null;
  const datePart = dueDate.slice(0, 10);
  const [y, m, d] = datePart.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return null;

  let hours = 9;
  let minutes = 0;
  if (timeStr) {
    const match = timeStr.match(/(\d{1,2}):(\d{2})/);
    if (match) {
      hours = Math.min(23, Math.max(0, parseInt(match[1], 10)));
      minutes = Math.min(59, Math.max(0, parseInt(match[2], 10)));
    }
  }

  const target = new Date(y, m - 1, d, hours, minutes, 0, 0);
  return Number.isNaN(target.getTime()) ? null : target;
}

export async function cancelTodoReminder(todoId: string): Promise<void> {
  const Notifications = getNotificationsModule();
  if (!Notifications) return;
  try {
    const map = await readJson<Record<string, string>>(NOTIF_MAP_KEY, {});
    const existingId = map[todoId];
    if (existingId) {
      await Notifications.cancelScheduledNotificationAsync(existingId);
      delete map[todoId];
      await writeJson(NOTIF_MAP_KEY, map);
    }
  } catch {
    // Ignore in unsupported environments
  }
}

export async function scheduleTodoReminder(todo: Todo): Promise<void> {
  const Notifications = getNotificationsModule();
  if (!Notifications) return;

  await cancelTodoReminder(todo.id);

  if (todo.completed || !todo.dueDate) return;

  const targetDate = parseReminderDate(todo.dueDate, todo.reminderTime || todo.dueTime);
  if (!targetDate || targetDate.getTime() <= Date.now() + 5000) return;

  const granted = await ensureNotificationPermissions();
  if (!granted) return;

  try {
    const notifId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Reminder: ${todo.title}`,
        body: todo.description || `Priority: ${todo.priority}`,
        data: { todoId: todo.id, spaceId: todo.spaceId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes?.DATE ?? 'date',
        date: targetDate,
      },
    });
    const map = await readJson<Record<string, string>>(NOTIF_MAP_KEY, {});
    map[todo.id] = notifId;
    await writeJson(NOTIF_MAP_KEY, map);
  } catch {
    // Ignore scheduling errors silently
  }
}
