import Constants from 'expo-constants';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { ScreenScaffold } from '../components/ScreenScaffold';
import type { ThemeColors, ThemeMode } from '../components/ThemeProvider';
import { useTheme } from '../components/ThemeProvider';
import type { LuxuryFonts } from '../theme/fonts';
import {
  clearAllScheduledTaskReminders,
  syncRemindersFromTasks,
} from '../services/notificationService';
import {
  DEFAULT_REMINDER_LEADS,
  getReminderLeads,
  getRemindersEnabled,
  setReminderLeads,
  setRemindersEnabled,
  type ReminderLeadId,
  type ReminderLeadSettings,
} from '../services/preferencesService';
import { useAuth } from '../services/AuthContext';
import { useTaskData } from '../services/TaskDataContext';
import type { Task } from '../services/types';

type LeadToggleRowProps = {
  label: string;
  sub: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  isLast?: boolean;
  fonts: LuxuryFonts;
  colors: ThemeColors;
};

function LeadToggleRow({
  label,
  sub,
  value,
  onValueChange,
  disabled,
  isLast,
  fonts,
  colors,
}: LeadToggleRowProps) {
  return (
    <View
      style={[
        styles.leadRow,
        !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
        disabled ? styles.leadMuted : undefined,
      ]}
    >
      <View style={styles.rowBetween}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={{ fontFamily: fonts.bodySemiBold, color: colors.text, fontSize: 15 }}>{label}</Text>
          <Text
            style={[
              styles.helper,
              { marginTop: 6, marginBottom: 0, fontFamily: fonts.body, fontSize: 12 },
              { color: colors.textMuted },
            ]}
          >
            {sub}
          </Text>
        </View>
        <Switch
          disabled={!!disabled}
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: colors.border, true: colors.primaryMuted }}
          thumbColor={value ? colors.primary : colors.surfaceMuted}
        />
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const { colors, fonts, rawMode, setMode } = useTheme();
  const { user, signOut } = useAuth();
  const { tasks } = useTaskData();
  const [remindersOn, setRemindersOnState] = useState(true);
  const [reminderLeads, setReminderLeadsState] = useState<ReminderLeadSettings>(DEFAULT_REMINDER_LEADS);

  useEffect(() => {
    let alive = true;
    getRemindersEnabled().then((v) => {
      if (alive) setRemindersOnState(v);
    });
    getReminderLeads().then((v) => {
      if (alive) setReminderLeadsState(v);
    });
    return () => {
      alive = false;
    };
  }, []);

  const persistReminders = useCallback(
    async (on: boolean) => {
      setRemindersOnState(on);
      await setRemindersEnabled(on);
      if (!on) await clearAllScheduledTaskReminders();
      else await syncRemindersFromTasks(tasks);
    },
    [tasks],
  );

  const persistLead = useCallback(
    async (id: ReminderLeadId, value: boolean) => {
      const next = await setReminderLeads({ [id]: value });
      setReminderLeadsState(next);
      if (remindersOn) await syncRemindersFromTasks(tasks);
    },
    [remindersOn, tasks],
  );

  const exportPayload = useCallback(async () => {
    const lite = tasks.map((t: Task) => ({
      title: t.title,
      description: t.description,
      deadlineAt: t.deadlineAt.toISOString(),
      priority: t.priority,
      status: t.status,
      category: t.category,
      updatedAt: t.updatedAt ? t.updatedAt.toISOString() : null,
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      completionNote: t.completionNote || null,
    }));
    const body = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'BytraPlan',
        count: lite.length,
        tasks: lite,
      },
      null,
      2,
    );
    try {
      await Share.share({
        message: body,
        title: 'BytraPlan export',
      });
    } catch {
      Alert.alert('Export', 'Sharing is not available on this device.');
    }
  }, [tasks]);

  const themeModes: { mode: ThemeMode; label: string }[] = [
    { mode: 'system', label: 'System' },
    { mode: 'light', label: 'Light' },
    { mode: 'dark', label: 'Dark' },
  ];

  const version =
    Constants.expoConfig?.version ??
    Constants.nativeAppVersion ??
    Platform.select({ web: Constants.expoConfig?.runtimeVersion ?? '—', default: '1.0.0' });

  return (
    <ScreenScaffold scroll>
      <Text style={[styles.title, { color: colors.text, fontFamily: fonts.displayBold }]}>
        Studio
      </Text>
      <Text style={[styles.sub, { color: colors.textMuted, fontFamily: fonts.body }]}>
        Account controls, briefing exports, and experience tuning for resale-ready demos.
      </Text>

      <Text style={[styles.section, { color: colors.text, fontFamily: fonts.displayRegular }]}>
        Workspace
      </Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.meta, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
          Operator
        </Text>
        <Text style={[styles.email, { color: colors.text, fontFamily: fonts.bodySemiBold }]}>
          {user?.email ?? 'Signed in'}
        </Text>
        <Text style={[styles.helper, { color: colors.textMuted, fontFamily: fonts.body }]}>
          Invite stakeholders with this identity for premium white-label previews.
        </Text>
      </View>

      <Text style={[styles.section, { color: colors.text, fontFamily: fonts.displayRegular }]}>
        Deadline prompts
      </Text>
      <View style={[styles.card, styles.rowBetween, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={[styles.meta, { color: colors.text, fontFamily: fonts.bodySemiBold }]}>
            Scheduled alerts
          </Text>
          <Text style={[styles.helper, { color: colors.textMuted, fontFamily: fonts.body }]}>
            Bật/tắt toàn bộ nhắc hẹn. Nội dung thông báo hiển thị tiếng Việt trên máy.
          </Text>
        </View>
        <Switch
          value={remindersOn}
          onValueChange={(v) => void persistReminders(v)}
          trackColor={{ false: colors.border, true: colors.primaryMuted }}
          thumbColor={remindersOn ? colors.primary : colors.surfaceMuted}
        />
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.meta, { color: colors.text, fontFamily: fonts.bodySemiBold }]}>
          Lịch nhắc
        </Text>
        <Text style={[styles.helper, { marginTop: 0, marginBottom: 12 }, { color: colors.textMuted }]}>
          Mỗi công việc có deadline trong tương lai sẽ lên lịch theo các mốc đã bật (bỏ qua mốc đã qua).
        </Text>
        <LeadToggleRow
          label="Trước 1 ngày"
          sub="Nhắc trước deadline đúng 24 giờ"
          fonts={fonts}
          colors={colors}
          disabled={!remindersOn}
          value={reminderLeads.dayBefore}
          onValueChange={(v) => void persistLead('dayBefore', v)}
        />
        <LeadToggleRow
          label="Trước 1 giờ"
          sub="Nhắc trước deadline đúng 1 giờ"
          fonts={fonts}
          colors={colors}
          disabled={!remindersOn}
          value={reminderLeads.hourBefore}
          onValueChange={(v) => void persistLead('hourBefore', v)}
        />
        <LeadToggleRow
          label="Đúng giờ hạn"
          sub="Push khi tới đúng thời điểm deadline"
          fonts={fonts}
          colors={colors}
          disabled={!remindersOn}
          value={reminderLeads.atDeadline}
          onValueChange={(v) => void persistLead('atDeadline', v)}
          isLast
        />
      </View>

      <Text style={[styles.section, { color: colors.text, fontFamily: fonts.displayRegular }]}>
        Ambience
      </Text>
      <View style={[styles.segment, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}>
        {themeModes.map(({ mode, label }) => {
          const active = rawMode === mode;
          return (
            <Pressable
              key={mode}
              onPress={() => setMode(mode)}
              style={[styles.segInner, active && { backgroundColor: colors.surface }]}
            >
              <Text
                style={{
                  fontFamily: fonts.bodySemiBold,
                  color: active ? colors.primary : colors.textMuted,
                  fontSize: 13,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => void exportPayload()}
        style={[styles.exportBtn, { borderColor: colors.primary, backgroundColor: colors.primaryMuted }]}
      >
        <Text style={[styles.exportLabel, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
          Export JSON snapshot
        </Text>
        <Text style={[styles.helper, { color: colors.textMuted, fontFamily: fonts.body }]}>
          Share sanitized task data — perfect for auditors or migration pilots.
        </Text>
      </Pressable>

      <View style={[styles.card, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
        <Text style={[styles.meta, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
          Compliance footprint
        </Text>
        <Text style={[styles.helper, { color: colors.textMuted, fontFamily: fonts.body }]}>
          Firebase authentication + AES-TLS transports. Customize privacy copy before App Store submission.
        </Text>
      </View>

      <Text style={[styles.helper, { color: colors.textMuted, fontFamily: fonts.body, marginTop: 12 }]}>
        Build {typeof version === 'string' ? version : String(version)} · {Platform.OS}
      </Text>

      <Pressable
        accessibilityRole="button"
        onPress={() => signOut()}
        style={styles.logout}
      >
        <Text style={[styles.logoutText, { color: colors.danger, fontFamily: fonts.bodySemiBold }]}>
          Sign out
        </Text>
      </Pressable>
    </ScreenScaffold>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 34, letterSpacing: -0.8, marginTop: 4 },
  sub: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
    opacity: 0.93,
  },
  section: { marginTop: 28, fontSize: 20, letterSpacing: -0.25, marginBottom: 12 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    marginBottom: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  meta: {
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginBottom: 8,
    opacity: 0.92,
  },
  email: { fontSize: 16 },
  helper: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.9,
  },
  leadRow: { paddingVertical: 14 },
  leadMuted: { opacity: 0.45 },
  segment: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  segInner: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
  },
  exportBtn: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    marginTop: 6,
    marginBottom: 12,
  },
  exportLabel: { fontSize: 15, marginBottom: 6 },
  logout: {
    marginTop: 28,
    marginBottom: 32,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { fontSize: 15 },
});
