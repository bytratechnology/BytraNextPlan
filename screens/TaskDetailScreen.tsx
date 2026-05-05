import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { PriorityBadge } from '../components/PriorityBadge';
import { useTheme } from '../components/ThemeProvider';
import type { AppStackParamList } from '../navigation/types';
import { TASK_CATEGORY_LABELS } from '../services/categories';
import { isBeforeDay, isSameCalendarDay, startOfToday } from '../services/dateUtils';
import { cancelTaskReminder } from '../services/notificationService';
import { deleteTask, duplicateTask, updateTask } from '../services/taskService';
import type { TaskStatus } from '../services/types';
import { useAuth } from '../services/AuthContext';
import { useTaskData } from '../services/TaskDataContext';

const statusLabel: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Closed',
};

function formatWhen(d: Date): string {
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function briefRef(taskId: string): string {
  const s = taskId.replace(/[^a-zA-Z0-9]/g, '');
  const tail = s.slice(-8).toUpperCase();
  return tail.length >= 6 ? tail : taskId.slice(0, 8).toUpperCase();
}

function deadlineOutlook(deadline: Date, status: TaskStatus): { line: string; tone: 'ok' | 'warn' | 'late' | 'muted' } {
  if (status === 'done') return { line: 'No pending obligation', tone: 'muted' };
  const sod = startOfToday();
  const now = new Date();

  if (isBeforeDay(deadline, sod)) {
    const days = Math.ceil((sod.getTime() - deadline.getTime()) / (24 * 60 * 60 * 1000));
    return { line: `Overdue · ${days}d past window`, tone: 'late' };
  }
  if (isSameCalendarDay(deadline, now)) {
    return { line: 'Due today — priority lane', tone: 'warn' };
  }
  const diffMs = deadline.getTime() - sod.getTime();
  const days = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  return { line: `Opens in ${days} day${days > 1 ? 's' : ''}`, tone: 'ok' };
}

type Tone = ThemeColorsTone;
/** Narrow pick for helpers */
interface ThemeColorsTone {
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  danger: string;
  success: string;
}

function toneColor(tone: DeadlineTone, colors: ThemeColorsTone): string {
  if (tone === 'late') return colors.danger;
  if (tone === 'warn') return colors.primary;
  if (tone === 'ok') return colors.success;
  return colors.textMuted;
}

type DeadlineTone = 'ok' | 'warn' | 'late' | 'muted';

export default function TaskDetailScreen() {
  const route = useRoute<RouteProp<AppStackParamList, 'TaskDetail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { taskId } = route.params;
  const { tasks, loading: tasksLoading } = useTaskData();
  const { user } = useAuth();
  const { colors, fonts, effectiveDark } = useTheme();

  const [completeOpen, setCompleteOpen] = useState(false);
  const [completionDraft, setCompletionDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const task = useMemo(() => tasks.find((t) => t.id === taskId), [tasks, taskId]);

  useEffect(() => {
    if (!tasksLoading && !tasks.some((t) => t.id === taskId)) {
      navigation.goBack();
    }
  }, [tasksLoading, tasks, taskId, navigation]);

  useEffect(() => {
    if (task?.completionNote) setNoteDraft(task.completionNote);
    else setNoteDraft('');
  }, [task?.completionNote, task?.id]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Dossier',
      headerRight: task
        ? () => (
            <Pressable
              accessibilityLabel="Edit dossier"
              onPress={() => navigation.navigate('TaskForm', { taskId: task.id })}
              hitSlop={14}
              style={styles.hdrBtn}
            >
              <Ionicons name="create-outline" size={24} color={colors.primary} />
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, task, colors.primary]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusyAction(key);
    try {
      await fn();
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        /* optional */
      }
    } finally {
      setBusyAction(null);
    }
  };

  const openComplete = () => {
    setCompletionDraft(task?.completionNote ?? '');
    setCompleteOpen(true);
  };

  const submitComplete = async () => {
    if (!task) return;
    await run('complete', async () => {
      await updateTask(task.id, {
        status: 'done',
        completionNote: completionDraft,
      });
      setCompleteOpen(false);
    });
  };

  const reopen = () => {
    if (!task) return;
    Alert.alert('Reopen dossier', 'Closure record will be archived from this revision.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reopen',
        onPress: () =>
          void run('reopen', async () => {
            await updateTask(task.id, { status: 'todo' });
          }),
      },
    ]);
  };

  const postpone = () => {
    if (!task) return;
    const next = new Date(task.deadlineAt);
    next.setDate(next.getDate() + 1);
    void run('postpone', async () => {
      await updateTask(task.id, { deadlineAt: next });
    });
  };

  const shareBrief = async () => {
    if (!task) return;
    const lines = [
      `REFERENCE · ${briefRef(task.id)}`,
      `Subject: ${task.title}`,
      `Status: ${statusLabel[task.status]} · ${task.priority} · ${TASK_CATEGORY_LABELS[task.category]}`,
      `Deadline: ${formatWhen(task.deadlineAt)}`,
      task.description.trim() ? `\nScope:\n${task.description.trim()}` : '',
      task.status === 'done' && task.completionNote.trim()
        ? `\nClosure record:\n${task.completionNote.trim()}`
        : '',
    ];
    try {
      await Share.share({ message: lines.join('\n'), title: task.title });
    } catch {
      Alert.alert('Share', 'Unable to share on this device.');
    }
  };

  const onDuplicate = () => {
    if (!task || !user) return;
    void run('dup', async () => {
      const newId = await duplicateTask(user.uid, task);
      navigation.replace('TaskDetail', { taskId: newId });
    });
  };

  const onDelete = () => {
    if (!task) return;
    Alert.alert('Retire dossier', 'Permanently remove from repository?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          void run('del', async () => {
            await cancelTaskReminder(task.id);
            await deleteTask(task.id);
            navigation.goBack();
          }),
      },
    ]);
  };

  const saveClosureNote = () => {
    if (!task || task.status !== 'done') return;
    void run('note', async () => {
      await updateTask(task.id, { completionNote: noteDraft });
    });
  };

  if (!task) {
    if (tasksLoading) {
      return (
        <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.flex}>
          <SafeAreaView style={styles.flex}>
            <View style={styles.emptyCenter}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadCopy, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
                Retrieving dossier…
              </Text>
            </View>
          </SafeAreaView>
        </LinearGradient>
      );
    }
    return null;
  }

  const lastTouch = task.updatedAt ?? task.createdAt;
  const outlook = deadlineOutlook(task.deadlineAt, task.status);
  const heroShadow = effectiveDark
    ? { shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 24, shadowOffset: { width: 0, height: 14 }, elevation: 12 }
    : { shadowColor: '#3D3428', shadowOpacity: 0.12, shadowRadius: 28, shadowOffset: { width: 0, height: 16 }, elevation: 8 };

  return (
    <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Hero */}
          <View style={[styles.heroShell, heroShadow as object]}>
            <LinearGradient
              colors={[colors.primary, colors.primaryDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.heroStripe}
            />
            <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.heroRef, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
                REF · {briefRef(task.id)}
              </Text>
              {task.status === 'done' ? (
                <View style={[styles.seal, { borderColor: `${colors.success}66`, backgroundColor: `${colors.success}14` }]}>
                  <Ionicons name="shield-checkmark" size={16} color={colors.success} />
                  <Text style={[styles.sealTxt, { color: colors.success, fontFamily: fonts.bodySemiBold }]}>
                    Verified closed
                  </Text>
                  {task.completedAt ? (
                    <Text style={[styles.sealSub, { color: colors.textMuted, fontFamily: fonts.body }]}>
                      {formatWhen(task.completedAt)}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              <Text style={[styles.title, { color: colors.text, fontFamily: fonts.displayBold }]}>
                {task.title}
              </Text>

              <View style={styles.heroMeta}>
                <PriorityBadge priority={task.priority} />
                <HeroPill
                  colors={colors}
                  fonts={fonts}
                  icon="flag-outline"
                  label={statusLabel[task.status]}
                />
                <HeroPill
                  colors={colors}
                  fonts={fonts}
                  icon="folder-outline"
                  label={TASK_CATEGORY_LABELS[task.category]}
                />
              </View>
            </View>
          </View>

          {/* Schedule KPI */}
          <SectionCard colors={colors} fonts={fonts} icon="calendar" title="Cadence">
            <Text style={[styles.kpiDate, { color: colors.text, fontFamily: fonts.displayRegular }]}>
              {formatWhen(task.deadlineAt)}
            </Text>
            <Text style={[styles.kpiOutlook, { color: toneColor(outlook.tone, colors), fontFamily: fonts.bodySemiBold }]}>
              {outlook.line}
            </Text>
          </SectionCard>

          {/* Scope */}
          <SectionCard colors={colors} fonts={fonts} icon="document-text-outline" title="Scope & narrative">
            {task.description.trim().length > 0 ? (
              <Text style={[styles.scopeBody, { color: colors.text, fontFamily: fonts.body }]}>
                {task.description.trim()}
              </Text>
            ) : (
              <View style={[styles.emptyScope, { borderColor: colors.border }]}>
                <Ionicons name="ellipsis-horizontal" size={20} color={colors.textMuted} />
                <Text style={[styles.emptyScopeTxt, { color: colors.textMuted, fontFamily: fonts.body }]}>
                  Attach detail in Edit — aligns this dossier with client-facing reviews.
                </Text>
              </View>
            )}
          </SectionCard>

          {task.status === 'done' ? (
            <SectionCard colors={colors} fonts={fonts} icon="ribbon-outline" title="Closure record">
              <Text style={[styles.sectionLead, { color: colors.textMuted, fontFamily: fonts.body }]}>
                Stored with sign-off timestamps for concierge, QA, and portfolio audits.
              </Text>
              <TextInput
                value={noteDraft}
                onChangeText={setNoteDraft}
                placeholder="Evidence, verifier, artefacts delivered…"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  styles.closureInput,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    fontFamily: fonts.body,
                  },
                ]}
              />
              <Button
                label="Commit amendment"
                variant="secondary"
                onPress={() => saveClosureNote()}
                loading={busyAction === 'note'}
                disabled={busyAction !== null && busyAction !== 'note'}
              />
            </SectionCard>
          ) : null}

          <SectionCard colors={colors} fonts={fonts} icon="git-commit-outline" title="Activity ledger">
            <TimelineStep label="Captured" ts={task.createdAt} fonts={fonts} colors={colors} isFirst />
            <TimelineStep label="Amended" ts={lastTouch} fonts={fonts} colors={colors} />
            {task.completedAt ? (
              <TimelineStep label="Sign-off" ts={task.completedAt} fonts={fonts} colors={colors} accent />
            ) : (
              <TimelinePlaceholder colors={colors} fonts={fonts} />
            )}
          </SectionCard>

          <SectionCard colors={colors} fonts={fonts} icon="layers-outline" title="Operations">
            <View style={styles.opsPrimary}>
              {task.status !== 'done' ? (
                <>
                  <View style={{ marginBottom: 10 }}>
                    <Button label="Formal close" onPress={() => openComplete()} loading={busyAction !== null && busyAction === 'complete'} disabled={busyAction !== null && busyAction !== 'complete'} />
                  </View>
                  <View style={styles.opsRow}>
                    <OpButton
                      flex
                      label="Slip +1d"
                      icon="time-outline"
                      onPress={() => postpone()}
                      colors={colors}
                      fonts={fonts}
                      busy={busyAction === 'postpone'}
                      disabled={busyAction !== null}
                    />
                    <View style={{ width: 10 }} />
                    <OpButton
                      flex
                      label="Duplicate"
                      icon="copy-outline"
                      onPress={() => onDuplicate()}
                      colors={colors}
                      fonts={fonts}
                      busy={busyAction === 'dup'}
                      disabled={busyAction !== null || !user}
                    />
                  </View>
                  <View style={[styles.opsRow, { marginTop: 10 }]}>
                    <OpButton
                      flex
                      label="Transmit"
                      icon="share-outline"
                      onPress={() => void shareBrief()}
                      colors={colors}
                      fonts={fonts}
                    />
                    <View style={{ width: 10 }} />
                    <OpButton
                      flex
                      label="Retire"
                      icon="trash-outline"
                      onPress={() => onDelete()}
                      colors={colors}
                      fonts={fonts}
                      danger
                      busy={busyAction === 'del'}
                      disabled={busyAction !== null}
                    />
                  </View>
                </>
              ) : (
                <>
                  <View style={{ marginBottom: 10 }}>
                    <Button
                      variant="secondary"
                      label="Reopen for revision"
                      onPress={() => reopen()}
                      disabled={busyAction !== null}
                    />
                  </View>
                  <View style={styles.opsRow}>
                    <OpButton
                      flex
                      label="Duplicate"
                      icon="copy-outline"
                      onPress={() => onDuplicate()}
                      colors={colors}
                      fonts={fonts}
                      busy={busyAction === 'dup'}
                      disabled={busyAction !== null || !user}
                    />
                    <View style={{ width: 10 }} />
                    <OpButton
                      flex
                      label="Transmit"
                      icon="share-outline"
                      onPress={() => void shareBrief()}
                      colors={colors}
                      fonts={fonts}
                    />
                  </View>
                  <View style={{ marginTop: 10 }}>
                    <OpButton
                      label="Retire dossier"
                      icon="trash-outline"
                      onPress={() => onDelete()}
                      colors={colors}
                      fonts={fonts}
                      danger
                      busy={busyAction === 'del'}
                      disabled={busyAction !== null}
                    />
                  </View>
                </>
              )}
            </View>
            <Text style={[styles.footerNote, { color: colors.textMuted, fontFamily: fonts.body }]}>
              Mirrors Cloud Firestore. Optimised for board packs, escrow reviews, and white-label storefronts.
            </Text>
          </SectionCard>
        </ScrollView>

        <Modal transparent visible={completeOpen} animationType="slide">
          <View style={styles.sheetWrap}>
            <Pressable
              style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
              onPress={() => setCompleteOpen(false)}
            />
            <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.sheetGrab, { backgroundColor: colors.border }]} />
              <LinearGradient
                colors={[colors.primaryMuted, `${colors.surface}00`]}
                style={StyleSheet.absoluteFillObject}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                pointerEvents="none"
              />
              <Text style={[styles.sheetEyebrow, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
                CLOSURE PACKAGE
              </Text>
              <Text style={[styles.sheetTitle, { color: colors.text, fontFamily: fonts.displayBold }]}>
                Formal sign-off
              </Text>
              <Text style={[styles.sheetLead, { color: colors.textMuted, fontFamily: fonts.body }]}>
                Executes `status · completedAt · closure narrative` atomically — suitable for compliance trails.
              </Text>
              <TextInput
                value={completionDraft}
                onChangeText={setCompletionDraft}
                placeholder="Outcome linkage, artefacts, verifier initials…"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  styles.sheetInput,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    fontFamily: fonts.body,
                  },
                ]}
              />
              <View style={styles.sheetActions}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Button label="Discard" variant="ghost" onPress={() => setCompleteOpen(false)} />
                </View>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Button
                    label="Execute close"
                    onPress={() => void submitComplete()}
                    loading={busyAction === 'complete'}
                    disabled={busyAction !== null && busyAction !== 'complete'}
                  />
                </View>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

function SectionCard({
  title,
  icon,
  children,
  colors,
  fonts,
}: {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  children: React.ReactNode;
  colors: { surface: string; border: string; text: string; textMuted: string; primary: string };
  fonts: { displayRegular: string; bodyMedium: string };
}) {
  return (
    <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.sectionHeadRow}>
        <View style={[styles.sectionIconWrap, { backgroundColor: `${colors.primary}18` }]}>
          <Ionicons name={icon} size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.displayRegular }]}>{title}</Text>
          <View style={[styles.sectionRule, { backgroundColor: colors.border }]} />
        </View>
      </View>
      {children}
    </View>
  );
}

function HeroPill({
  label,
  icon,
  colors,
  fonts,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: { border: string; text: string; primary: string; surfaceMuted: string };
  fonts: { bodyMedium: string };
}) {
  return (
    <View style={[styles.heroPill, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}>
      <Ionicons name={icon} size={14} color={colors.primary} />
      <Text style={[styles.heroPillTxt, { color: colors.text, fontFamily: fonts.bodyMedium }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function TimelineStep({
  label,
  ts,
  fonts,
  colors,
  isFirst,
  accent,
}: {
  label: string;
  ts: Date;
  fonts: { body: string; bodyMedium: string; bodySemiBold: string };
  colors: { text: string; textMuted: string; border: string; primary: string; success: string };
  isFirst?: boolean;
  accent?: boolean;
}) {
  const dotBorder = accent ? colors.success : colors.primary;
  const dotFill = accent ? `${colors.success}22` : `${colors.primary}18`;
  return (
    <View style={styles.tlRow}>
      <View style={styles.tlRail}>
        {!isFirst ? <View style={[styles.tlSeg, { backgroundColor: colors.border }]} /> : null}
        <View style={[styles.tlDot, { borderColor: dotBorder, backgroundColor: dotFill }]} />
        <View style={[styles.tlSeg, { backgroundColor: colors.border, flex: 1 }]} />
      </View>
      <View style={styles.tlBody}>
        <Text style={[styles.tlLabel, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>{label.toUpperCase()}</Text>
        <Text style={[styles.tlValue, { color: colors.text, fontFamily: accent ? fonts.bodySemiBold : fonts.body }]}>
          {formatWhen(ts)}
        </Text>
      </View>
    </View>
  );
}

function TimelinePlaceholder({ colors, fonts }: { colors: { textMuted: string; border: string }; fonts: { body: string } }) {
  return (
    <View style={styles.tlRow}>
      <View style={styles.tlRail}>
        <View style={[styles.tlSeg, { backgroundColor: colors.border }]} />
        <View style={[styles.tlDot, { borderColor: colors.border, backgroundColor: 'transparent' }]} />
      </View>
      <View style={styles.tlBody}>
        <Text style={[styles.tlValue, { color: colors.textMuted, fontFamily: fonts.body, fontStyle: 'italic' }]}>
          Awaiting executive sign-off
        </Text>
      </View>
    </View>
  );
}

function OpButton({
  label,
  icon,
  onPress,
  colors,
  fonts,
  danger,
  busy,
  disabled,
  flex: flex1,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  colors: { surface: string; border: string; danger: string; primary: string; text: string };
  fonts: { bodySemiBold: string };
  danger?: boolean;
  busy?: boolean;
  disabled?: boolean;
  flex?: boolean;
}) {
  const fg = danger ? colors.danger : colors.primary;
  return (
    <Pressable
      onPress={() => (!disabled ? onPress() : null)}
      style={[
        styles.opBtn,
        flex1 && { flex: 1 },
        {
          opacity: disabled ? 0.45 : 1,
          borderColor: danger ? `${colors.danger}55` : colors.border,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={[styles.opBtnLbl, { color: danger ? colors.danger : colors.text, fontFamily: fonts.bodySemiBold }]}>
        {busy ? '…' : label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48 },
  hdrBtn: { marginRight: 4, padding: 4 },
  emptyCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadCopy: { marginTop: 14, fontSize: 14, letterSpacing: 0.3 },
  heroShell: { marginBottom: 18, borderRadius: 22, overflow: 'hidden' },
  heroStripe: { height: 4, width: '100%' },
  heroCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  heroRef: { fontSize: 11, letterSpacing: 2.2, marginBottom: 12, opacity: 0.9 },
  seal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 14,
  },
  sealTxt: { fontSize: 12, letterSpacing: 0.4 },
  sealSub: { fontSize: 11, width: '100%', marginTop: 2 },
  title: { fontSize: 28, letterSpacing: -0.7, lineHeight: 34 },
  heroMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16, alignItems: 'center' },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: '100%',
  },
  heroPillTxt: { fontSize: 12, maxWidth: 140 },
  sectionCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    marginBottom: 14,
  },
  sectionHeadRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  sectionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 18, letterSpacing: -0.3 },
  sectionRule: { height: 2, width: 36, marginTop: 8, borderRadius: 2, opacity: 0.65 },
  kpiDate: { fontSize: 22, letterSpacing: -0.4, marginBottom: 8 },
  kpiOutlook: { fontSize: 13, letterSpacing: 0.2 },
  sectionLead: { fontSize: 13, lineHeight: 20, marginBottom: 12, opacity: 0.92 },
  scopeBody: { fontSize: 16, lineHeight: 25 },
  emptyScope: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 10,
  },
  emptyScopeTxt: { textAlign: 'center', fontSize: 14, lineHeight: 21, maxWidth: 280 },
  closureInput: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    minHeight: 112,
    textAlignVertical: 'top',
    marginBottom: 12,
    fontSize: 15,
  },
  tlRow: { flexDirection: 'row', marginBottom: 4 },
  tlRail: { width: 28, alignItems: 'center' },
  tlSeg: { width: 2, flex: 0 },
  tlDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    marginVertical: 4,
  },
  tlBody: { flex: 1, paddingBottom: 14, paddingLeft: 4 },
  tlLabel: { fontSize: 10, letterSpacing: 1.4, marginBottom: 4 },
  tlValue: { fontSize: 15, lineHeight: 21 },
  opsPrimary: { marginTop: 4 },
  opsRow: { flexDirection: 'row' },
  opBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  opBtnLbl: { fontSize: 13 },
  footerNote: { marginTop: 14, fontSize: 12, lineHeight: 18, opacity: 0.88, letterSpacing: 0.15 },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 36 : 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  sheetGrab: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 16,
    opacity: 0.55,
  },
  sheetEyebrow: { fontSize: 10, letterSpacing: 2.6, marginBottom: 8 },
  sheetTitle: { fontSize: 26, letterSpacing: -0.5, marginBottom: 8 },
  sheetLead: { fontSize: 14, lineHeight: 21, marginBottom: 14, opacity: 0.92 },
  sheetInput: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    minHeight: 128,
    textAlignVertical: 'top',
    fontSize: 15,
    marginBottom: 8,
  },
  sheetActions: { flexDirection: 'row', marginTop: 16 },
});
