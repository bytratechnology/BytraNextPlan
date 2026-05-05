import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { useTheme } from '../components/ThemeProvider';
import type { AppStackParamList } from '../navigation/types';
import { TASK_CATEGORY_IDS, TASK_CATEGORY_LABELS, type TaskCategoryId } from '../services/categories';
import { cancelTaskReminder } from '../services/notificationService';
import { createTask, deleteTask, updateTask } from '../services/taskService';
import type { TaskInput, TaskPriority, TaskStatus } from '../services/types';
import { useAuth } from '../services/AuthContext';
import { useTaskData } from '../services/TaskDataContext';

function defaultDeadline(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d;
}

export default function TaskFormScreen() {
  const route = useRoute<RouteProp<AppStackParamList, 'TaskForm'>>();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { colors, effectiveDark, fonts } = useTheme();
  const { user } = useAuth();
  const { tasks } = useTaskData();

  const taskId = route.params?.taskId;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadlineAt, setDeadlineAt] = useState(defaultDeadline);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [category, setCategory] = useState<TaskCategoryId>('general');
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!taskId) {
      setTitle('');
      setDescription('');
      setDeadlineAt(defaultDeadline());
      setPriority('medium');
      setStatus('todo');
      setCategory('general');
      return;
    }
    const found = tasks.find((t) => t.id === taskId);
    if (!found) return;
    setTitle(found.title);
    setDescription(found.description);
    setDeadlineAt(found.deadlineAt);
    setPriority(found.priority);
    setStatus(found.status);
    setCategory(found.category);
  }, [taskId, tasks]);

  const onSave = async () => {
    setFormError(null);
    if (!title.trim()) {
      setFormError('Title is required.');
      return;
    }
    if (!user) return;
    setSaving(true);
    try {
      const payload: TaskInput = {
        title,
        description,
        deadlineAt,
        priority,
        status,
        category,
      };
      if (taskId) {
        await updateTask(taskId, payload);
      } else {
        await createTask(user.uid, payload);
      }
      navigation.goBack();
    } catch {
      setFormError('Could not save task. Check your connection.');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    if (!taskId) return;
    Alert.alert('Delete task', 'Remove this task permanently?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelTaskReminder(taskId);
            await deleteTask(taskId);
            navigation.goBack();
          } catch {
            Alert.alert(
              'Error',
              'Could not delete the task.',
            );
          }
        },
      },
    ]);
  };

  const onDateChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') {
      setPickerOpen(false);
      if (event.type === 'dismissed') return;
    }
    if (date) setDeadlineAt(date);
  };

  const priorityOpts: TaskPriority[] = ['low', 'medium', 'high'];
  const statusOpts: TaskStatus[] = ['todo', 'in_progress', 'done'];
  const prLabel = (p: TaskPriority) =>
    p === 'high' ? 'High' : p === 'medium' ? 'Medium' : 'Low';
  const stLabel = (s: TaskStatus) =>
    s === 'done' ? 'Done' : s === 'in_progress' ? 'In progress' : 'To do';

  const dateLabel = deadlineAt.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.gradient}>
      <SafeAreaView edges={['bottom']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        {formError ? (
          <Text style={[styles.warn, { color: colors.danger, fontFamily: fonts.bodyMedium }]}>
            {formError}
          </Text>
        ) : null}
        <TextField label="Title" value={title} onChangeText={setTitle} />
        <TextField
          label="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          style={styles.area}
        />

        <Text style={[styles.label, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
          Category
        </Text>
        <View style={styles.chips}>
          {TASK_CATEGORY_IDS.map((cid) => {
            const selected = category === cid;
            return (
              <Pressable
                key={cid}
                onPress={() => setCategory(cid)}
                style={[
                  styles.chip,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? colors.primary : colors.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    fontFamily: fonts.bodySemiBold,
                    color: selected ? colors.primaryText : colors.text,
                    fontSize: 12,
                    letterSpacing: 0.2,
                  }}
                >
                  {TASK_CATEGORY_LABELS[cid]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
          Deadline
        </Text>
        <Pressable
          onPress={() => setPickerOpen(true)}
          style={[
            styles.dateBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={{ color: colors.text, fontSize: 15, fontFamily: fonts.body }}>{dateLabel}</Text>
        </Pressable>

        {Platform.OS === 'android' && pickerOpen ? (
          <DateTimePicker
            value={deadlineAt}
            mode="datetime"
            onChange={onDateChange}
          />
        ) : null}

        <Modal transparent visible={Platform.OS === 'ios' && pickerOpen} animationType="fade">
          <Pressable
            style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
            onPress={() => setPickerOpen(false)}
          >
            <Pressable style={[styles.modalCard, { backgroundColor: colors.surface }]}>
              <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
                <Pressable onPress={() => setPickerOpen(false)}>
                  <Text style={{ color: colors.primary, fontSize: 16, fontFamily: fonts.bodySemiBold }}>
                    Done
                  </Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={deadlineAt}
                mode="datetime"
                display="spinner"
                themeVariant={effectiveDark ? 'dark' : 'light'}
                onChange={onDateChange}
              />
            </Pressable>
          </Pressable>
        </Modal>

        <Text style={[styles.label, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
          Priority
        </Text>
        <View style={styles.chips}>
          {priorityOpts.map((p) => {
            const selected = priority === p;
            return (
              <Pressable
                key={p}
                onPress={() => setPriority(p)}
                style={[
                  styles.chip,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? colors.primary : colors.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    fontFamily: fonts.bodySemiBold,
                    color: selected ? colors.primaryText : colors.text,
                    fontSize: 13,
                    letterSpacing: 0.2,
                  }}
                >
                  {prLabel(p)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
          Status
        </Text>
        <View style={styles.chips}>
          {statusOpts.map((s) => {
            const selected = status === s;
            return (
              <Pressable
                key={s}
                onPress={() => setStatus(s)}
                style={[
                  styles.chip,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? colors.primary : colors.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    fontFamily: fonts.bodySemiBold,
                    color: selected ? colors.primaryText : colors.text,
                    fontSize: 13,
                    letterSpacing: 0.2,
                  }}
                >
                  {stLabel(s)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ height: 8 }} />

        <Button label="Save" onPress={onSave} loading={saving} disabled={saving} />
        {taskId ? (
          <View style={{ marginTop: 12 }}>
            <Button label="Delete" variant="danger" onPress={onDelete} disabled={saving} />
          </View>
        ) : null}
      </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  inner: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 44 },
  area: {
    minHeight: 92,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  label: {
    marginTop: 8,
    marginBottom: 8,
    fontSize: 12,
    letterSpacing: 1.05,
    textTransform: 'uppercase',
  },
  dateBtn: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    justifyContent: 'center',
    marginBottom: 14,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  warn: {
    marginBottom: 10,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
    paddingBottom: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
