import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TaskPriority } from '../services/types';
import { useTheme } from './ThemeProvider';

const labels: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const { colors, fonts, effectiveDark } = useTheme();

  const bg =
    priority === 'high'
      ? effectiveDark
        ? 'rgba(201, 168, 76, 0.18)'
        : 'rgba(179, 120, 68, 0.16)'
      : priority === 'medium'
        ? effectiveDark
          ? 'rgba(201, 168, 76, 0.1)'
          : 'rgba(166, 124, 82, 0.18)'
        : effectiveDark
          ? 'rgba(124, 182, 157, 0.15)'
          : 'rgba(61, 107, 82, 0.12)';

  const fg =
    priority === 'high'
      ? effectiveDark
        ? '#E8CF7A'
        : '#8B5724'
      : priority === 'medium'
        ? effectiveDark
          ? '#D4BF8F'
          : '#7D6242'
        : effectiveDark
          ? '#A8D4C0'
          : '#366147';

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: `${colors.primary}33` }]}>
      <Text style={[styles.text, { color: fg, fontFamily: fonts.bodySemiBold }]}>{labels[priority]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: {
    fontSize: 10,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
});
