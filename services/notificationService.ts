import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getReminderLeads, getRemindersEnabled } from './preferencesService';
import type { ReminderLeadSettings } from './preferencesService';
import type { Task } from './types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const MAP_KEY = '@bytraplan/task-notification-ids';

const MS_DAY = 24 * 60 * 60 * 1000;
const MS_HOUR = 60 * 60 * 1000;

function clipTitle(title: string, max = 72): string {
  const t = title.trim() || 'Công việc';
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

function reminderSlots(deadline: Date, leads: ReminderLeadSettings): { at: Date; kind: keyof ReminderLeadSettings }[] {
  const slots: { at: Date; kind: keyof ReminderLeadSettings }[] = [];
  if (leads.dayBefore) slots.push({ at: new Date(deadline.getTime() - MS_DAY), kind: 'dayBefore' });
  if (leads.hourBefore) slots.push({ at: new Date(deadline.getTime() - MS_HOUR), kind: 'hourBefore' });
  if (leads.atDeadline) slots.push({ at: new Date(deadline.getTime()), kind: 'atDeadline' });
  slots.sort((a, b) => a.at.getTime() - b.at.getTime());
  const seen = new Set<number>();
  return slots.filter((s) => {
    const t = s.at.getTime();
    if (seen.has(t)) return false;
    seen.add(t);
    return true;
  });
}

function notificationCopy(task: Task, kind: keyof ReminderLeadSettings): { title: string; body: string } {
  const name = clipTitle(task.title);
  switch (kind) {
    case 'dayBefore':
      return { title: 'Sắp đến hạn', body: `「${name}」còn 1 ngày nữa tới deadline.` };
    case 'hourBefore':
      return { title: 'Sắp đến hạn', body: `「${name}」còn khoảng 1 giờ nữa tới deadline.` };
    default:
      return { title: 'Đến hạn', body: `「${name}」đã tới deadline — xử lý ngay nhé.` };
  }
}

async function readIdMap(): Promise<Record<string, string[]>> {
  const raw = await AsyncStorage.getItem(MAP_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, string | string[]>;
    const out: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v)) out[k] = v.filter(Boolean);
      else if (typeof v === 'string' && v.length > 0) out[k] = [v];
    }
    return out;
  } catch {
    return {};
  }
}

async function writeIdMap(map: Record<string, string[]>): Promise<void> {
  await AsyncStorage.setItem(MAP_KEY, JSON.stringify(map));
}

export async function initNotificationInfrastructure(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('deadlines', {
      name: 'Deadline reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#C9A84C',
    });
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (!Device.isDevice) {
    return false;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.status === Notifications.PermissionStatus.GRANTED) return true;
  const next = await Notifications.requestPermissionsAsync();
  return next.status === Notifications.PermissionStatus.GRANTED;
}

export async function clearAllScheduledTaskReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await writeIdMap({});
}

export async function cancelTaskReminder(taskId: string): Promise<void> {
  const map = await readIdMap();
  const existing = map[taskId];
  if (!existing?.length) return;
  for (const nid of existing) {
    await Notifications.cancelScheduledNotificationAsync(nid).catch(() => undefined);
  }
  delete map[taskId];
  await writeIdMap(map);
}

export async function scheduleTaskReminder(task: Task): Promise<void> {
  const enabled = await getRemindersEnabled();
  if (!enabled) return;

  await cancelTaskReminder(task.id);

  if (task.status === 'done') return;

  const leads = await getReminderLeads();
  const slots = reminderSlots(task.deadlineAt, leads).filter((s) => s.at.getTime() > Date.now());
  if (!slots.length) return;

  const allowed = await requestNotificationPermissions();
  if (!allowed) return;

  const ids: string[] = [];
  for (const slot of slots) {
    const { title, body } = notificationCopy(task, slot.kind);
    const nid = await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: slot.at,
        channelId: 'deadlines',
      },
    });
    ids.push(nid);
  }

  const map = await readIdMap();
  map[task.id] = ids;
  await writeIdMap(map);
}

export async function syncRemindersFromTasks(tasks: Task[]): Promise<void> {
  const enabled = await getRemindersEnabled();
  if (!enabled) {
    await clearAllScheduledTaskReminders();
    return;
  }

  await initNotificationInfrastructure();
  const map = await readIdMap();
  const validIds = new Set(tasks.map((t) => t.id));
  for (const storedId of Object.keys(map)) {
    if (!validIds.has(storedId)) await cancelTaskReminder(storedId);
  }
  for (const task of tasks) {
    const eligible =
      task.status !== 'done' && task.deadlineAt.getTime() > Date.now();
    if (eligible) await scheduleTaskReminder(task);
    else await cancelTaskReminder(task.id);
  }
}
