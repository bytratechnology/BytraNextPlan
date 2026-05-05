import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TASK_CATEGORY_LABELS } from '../services/categories';
import type { Task } from '../services/types';
import { PriorityBadge } from './PriorityBadge';
import { useTheme } from './ThemeProvider';

type Props = {
  task: Task;
  onPress: () => void;
};

const statusLabel: Record<Task['status'], string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
};

function formatShort(d: Date): string {
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TaskCard({ task, onPress }: Props) {
  const { colors, fonts, effectiveDark } = useTheme();

  const shadowStyles = effectiveDark
    ? {
        shadowColor: '#C9A84C',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
        elevation: 6,
      }
    : {
        shadowColor: '#5A4E40',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.08,
        shadowRadius: 18,
        elevation: 4,
      };

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        shadowStyles,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.93 : 1,
        },
      ]}
    >
      <View style={[styles.accent, { backgroundColor: colors.primary }]} />
      <View style={styles.pad}>
        <Text
          style={[styles.category, { color: colors.primary, fontFamily: fonts.bodyMedium }]}
          numberOfLines={1}
        >
          {TASK_CATEGORY_LABELS[task.category]}
        </Text>
        <View style={styles.topRow}>
          <Text
            style={[styles.title, { color: colors.text, fontFamily: fonts.bodySemiBold }]}
            numberOfLines={2}
          >
            {task.title}
          </Text>
          <PriorityBadge priority={task.priority} />
        </View>
        {task.description ? (
          <Text
            style={[styles.desc, { color: colors.textMuted, fontFamily: fonts.body }]}
            numberOfLines={2}
          >
            {task.description}
          </Text>
        ) : null}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.metaRow}>
          <Text style={[styles.metaDate, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
            {formatShort(task.deadlineAt)}
          </Text>
          <Text
            style={[
              styles.metaStatus,
              {
                color: task.status === 'done' ? colors.success : colors.primary,
                fontFamily: fonts.bodySemiBold,
              },
            ]}
          >
            {statusLabel[task.status]}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 18,
    marginBottom: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  accent: {
    width: 5,
  },
  pad: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    paddingLeft: 14,
  },
  category: {
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 8,
    opacity: 0.95,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  desc: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
  },
  divider: {
    marginTop: 14,
    height: StyleSheet.hairlineWidth,
    opacity: 0.85,
  },
  metaRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaDate: {
    fontSize: 13,
    letterSpacing: -0.1,
    opacity: 0.92,
  },
  metaStatus: {
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
