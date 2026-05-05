import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useLayoutEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
  ScrollView,
  Switch,
  Pressable,
} from 'react-native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { EmptyState } from '../components/EmptyState';
import { HeaderAddButton } from '../components/HeaderAddButton';
import { LuxeScreenBg } from '../components/LuxeScreenBg';
import { SwipeableTaskRow } from '../components/SwipeableTaskRow';
import { useTheme } from '../components/ThemeProvider';
import {
  TASK_CATEGORY_IDS,
  TASK_CATEGORY_LABELS,
  type TaskCategoryId,
} from '../services/categories';
import type { AppStackParamList, MainTabParamList } from '../navigation/types';
import {
  filterTasks,
  sortTasks,
  buildHorizonSections,
  type SortKey,
  type StatusFilter,
} from '../services/taskListUtils';
import { cancelTaskReminder } from '../services/notificationService';
import { deleteTask, updateTask } from '../services/taskService';
import type { TaskStatus } from '../services/types';
import { useTaskData } from '../services/TaskDataContext';

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'todo', label: 'To do' },
  { key: 'in_progress', label: 'Doing' },
  { key: 'done', label: 'Done' },
];

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'deadline', label: 'Deadline' },
  { key: 'created', label: 'Created' },
  { key: 'priority', label: 'Priority' },
  { key: 'title', label: 'A → Z' },
];

const STATUS_SECTION_TITLE: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Completed',
};

export default function AllTasksScreen() {
  const { colors, fonts } = useTheme();
  const { tasks, loading, error } = useTaskData();
  const navigation =
    useNavigation<
      BottomTabNavigationProp<MainTabParamList, 'AllTasks'>
    >();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategoryId | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('deadline');
  const [hideCompleted, setHideCompleted] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => <HeaderAddButton />,
    });
  }, [navigation]);

  const openTask = (taskId: string) => {
    const stack =
      navigation.getParent<NativeStackNavigationProp<AppStackParamList>>();
    stack?.navigate('TaskDetail', { taskId });
  };

  const sections = useMemo(() => {
    let pool = [...tasks];
    if (hideCompleted && statusFilter === 'all') {
      pool = pool.filter((t) => t.status !== 'done');
    }
    let list = filterTasks(pool, search, statusFilter, categoryFilter);
    list = sortTasks(list, sort);

    if (statusFilter !== 'all') {
      return list.length
        ? [{ title: STATUS_SECTION_TITLE[statusFilter], data: list }]
        : [];
    }

    return buildHorizonSections(list, { includeCompleted: !hideCompleted });
  }, [tasks, search, statusFilter, categoryFilter, sort, hideCompleted]);

  const handleMarkDone = async (taskId: string) => {
    await updateTask(taskId, { status: 'done' });
  };

  const handleDelete = async (taskId: string) => {
    await cancelTaskReminder(taskId);
    await deleteTask(taskId);
  };

  if (loading && tasks.length === 0) {
    return (
      <LuxeScreenBg>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingLabel, { color: colors.textMuted, fontFamily: fonts.body }]}>
            Loading workspace…
          </Text>
        </View>
      </LuxeScreenBg>
    );
  }

  if (error) {
    return (
      <LuxeScreenBg>
        <View style={styles.center}>
          <Text style={[styles.err, { color: colors.danger, fontFamily: fonts.body }]}>{error}</Text>
        </View>
      </LuxeScreenBg>
    );
  }

  return (
    <LuxeScreenBg>
      <SectionList
        style={styles.flex}
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.controls}>
            <TextInput
              accessibilityLabel="Search tasks"
              placeholder="Search title, notes, category…"
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              style={[
                styles.search,
                {
                  fontFamily: fonts.body,
                  color: colors.text,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rowScroll}>
              {STATUS_OPTIONS.map(({ key, label }) => {
                const on = statusFilter === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setStatusFilter(key)}
                    style={[
                      styles.chip,
                      {
                        borderColor: on ? colors.primary : colors.border,
                        backgroundColor: on ? colors.primaryMuted : colors.surface,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.bodySemiBold,
                        color: on ? colors.primary : colors.textMuted,
                        fontSize: 12,
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rowScroll}>
              <Pressable
                onPress={() => setCategoryFilter('all')}
                style={[
                  styles.chip,
                  {
                    borderColor:
                      categoryFilter === 'all' ? colors.primary : colors.border,
                    backgroundColor:
                      categoryFilter === 'all' ? colors.primaryMuted : colors.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    fontFamily: fonts.bodySemiBold,
                    color:
                      categoryFilter === 'all' ? colors.primary : colors.textMuted,
                    fontSize: 12,
                  }}
                >
                  All
                </Text>
              </Pressable>
              {TASK_CATEGORY_IDS.map((cid) => {
                const on = categoryFilter === cid;
                return (
                  <Pressable
                    key={cid}
                    onPress={() => setCategoryFilter(on ? 'all' : cid)}
                    style={[
                      styles.chip,
                      {
                        borderColor: on ? colors.primary : colors.border,
                        backgroundColor: on ? colors.primaryMuted : colors.surface,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.bodySemiBold,
                        color: on ? colors.primary : colors.textMuted,
                        fontSize: 12,
                      }}
                    >
                      {TASK_CATEGORY_LABELS[cid]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.sortRow}>
              {SORT_OPTIONS.map(({ key, label }) => {
                const on = sort === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setSort(key)}
                    style={[
                      styles.sortChip,
                      on && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.bodyMedium,
                        color: on ? colors.text : colors.textMuted,
                        fontSize: 12,
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {statusFilter === 'all' ? (
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.textMuted, fontFamily: fonts.body }]}>
                  Hide completed buckets
                </Text>
                <Switch
                  value={hideCompleted}
                  onValueChange={setHideCompleted}
                  trackColor={{ false: colors.border, true: colors.primaryMuted }}
                  thumbColor={hideCompleted ? colors.primary : colors.surfaceMuted}
                />
              </View>
            ) : null}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={[styles.sectionHead, { backgroundColor: 'transparent' }]}>
            <Text
              style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.displayRegular }]}
            >
              {section.title}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            title="No matches"
            subtitle="Relax filters or add a richer mix of tasks across categories."
          />
        }
        renderItem={({ item }) => (
          <SwipeableTaskRow
            task={item}
            onPress={() => openTask(item.id)}
            onMarkDone={() => handleMarkDone(item.id)}
            onDelete={() => handleDelete(item.id)}
          />
        )}
      />
    </LuxeScreenBg>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: {
    paddingHorizontal: 22,
    paddingBottom: 40,
    paddingTop: 4,
    flexGrow: 1,
  },
  controls: { marginBottom: 8 },
  search: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    fontSize: 15,
    marginBottom: 10,
  },
  rowScroll: { marginBottom: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    marginRight: 8,
  },
  sortRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
    marginBottom: 6,
    marginTop: 4,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'transparent',
  },
  sortChip: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginRight: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 4,
  },
  switchLabel: { fontSize: 13 },
  sectionHead: {
    paddingVertical: 10,
    marginTop: 6,
    borderRadius: 8,
    paddingHorizontal: 2,
  },
  sectionTitle: { fontSize: 17, letterSpacing: -0.2 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingLabel: { marginTop: 16, fontSize: 15 },
  err: { textAlign: 'center', paddingHorizontal: 28 },
});
