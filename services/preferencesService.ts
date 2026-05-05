import AsyncStorage from '@react-native-async-storage/async-storage';

const REMINDERS_KEY = '@bytraplan/pref-reminders-v1';
const REMINDER_LEADS_KEY = '@bytraplan/pref-reminder-leads-v1';

/** Which moments (relative to deadline) should fire a notification. */
export type ReminderLeadId = 'dayBefore' | 'hourBefore' | 'atDeadline';

export type ReminderLeadSettings = Record<ReminderLeadId, boolean>;

export const DEFAULT_REMINDER_LEADS: ReminderLeadSettings = {
  dayBefore: true,
  hourBefore: true,
  atDeadline: true,
};

export async function getRemindersEnabled(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(REMINDERS_KEY);
  if (raw === null) return true;
  return raw === '1';
}

export async function setRemindersEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(REMINDERS_KEY, enabled ? '1' : '0');
}

export async function getReminderLeads(): Promise<ReminderLeadSettings> {
  const raw = await AsyncStorage.getItem(REMINDER_LEADS_KEY);
  if (!raw) return { ...DEFAULT_REMINDER_LEADS };
  try {
    const p = JSON.parse(raw) as Partial<ReminderLeadSettings>;
    return { ...DEFAULT_REMINDER_LEADS, ...p };
  } catch {
    return { ...DEFAULT_REMINDER_LEADS };
  }
}

/** Persists lead toggles and keeps at least one slot enabled. */
export async function setReminderLeads(patch: Partial<ReminderLeadSettings>): Promise<ReminderLeadSettings> {
  const cur = await getReminderLeads();
  const next: ReminderLeadSettings = { ...cur, ...patch };
  if (!next.dayBefore && !next.hourBefore && !next.atDeadline) {
    next.atDeadline = true;
  }
  await AsyncStorage.setItem(REMINDER_LEADS_KEY, JSON.stringify(next));
  return next;
}
