import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useLayoutEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { EmptyState } from '../components/EmptyState';
import { HeaderAddButton } from '../components/HeaderAddButton';
import { LuxeScreenBg } from '../components/LuxeScreenBg';
import { SwipeableTaskRow } from '../components/SwipeableTaskRow';
import { useTheme } from '../components/ThemeProvider';
import type { AppStackParamList, MainTabParamList } from '../navigation/types';
import { isSameCalendarDay } from '../services/dateUtils';
import { cancelTaskReminder } from '../services/notificationService';
import { deleteTask, updateTask } from '../services/taskService';
import { useTaskData } from '../services/TaskDataContext';

export default function TodayTasksScreen() {
  const { colors, fonts } = useTheme();
  const { tasks, loading, error } = useTaskData();
  const navigation =
    useNavigation<BottomTabNavigationProp<MainTabParamList, 'Today'>>();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => <HeaderAddButton />,
    });
  }, [navigation]);

  const list = useMemo(
    () => tasks.filter((t) => isSameCalendarDay(t.deadlineAt, new Date())),
    [tasks],
  );

  const openTask = useCallback(
    (taskId: string) => {
      const stack =
        navigation.getParent<NativeStackNavigationProp<AppStackParamList>>();
      stack?.navigate('TaskDetail', { taskId });
    },
    [navigation],
  );

  const handleMarkDone = useCallback(async (taskId: string) => {
    await updateTask(taskId, { status: 'done' });
  }, []);

  const handleDelete = useCallback(async (taskId: string) => {
    await cancelTaskReminder(taskId);
    await deleteTask(taskId);
  }, []);

  if (loading && tasks.length === 0) {
    return (
      <LuxeScreenBg>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingLabel, { color: colors.textMuted, fontFamily: fonts.body }]}>
            Preparing your day…
          </Text>
        </View>
      </LuxeScreenBg>
    );
  }

  if (error) {
    return (
      <LuxeScreenBg>
        <View style={styles.center}>
          <Text style={[styles.err, { color: colors.danger, fontFamily: fonts.body }]}>
            {error}
          </Text>
        </View>
      </LuxeScreenBg>
    );
  }

  return (
    <LuxeScreenBg>
      <View style={styles.root}>
        <FlatList
          data={list}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={[styles.subline, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
              {new Date().toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
              {' · '}
              swipe to complete or remove
            </Text>
          }
          ListEmptyComponent={
            <EmptyState
              title="This day is unwritten"
              subtitle="Pull in focus for today — swipe actions help you clear the board fast."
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
      </View>
    </LuxeScreenBg>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  list: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 36,
    flexGrow: 1,
  },
  subline: {
    fontSize: 12,
    letterSpacing: 0.6,
    marginBottom: 16,
    marginTop: 4,
    opacity: 0.9,
    lineHeight: 18,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingLabel: { marginTop: 16, fontSize: 15 },
  err: { textAlign: 'center', paddingHorizontal: 28 },
});
