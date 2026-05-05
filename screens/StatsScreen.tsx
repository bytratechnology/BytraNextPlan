import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import React, { useLayoutEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { HeaderAddButton } from '../components/HeaderAddButton';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { useTheme } from '../components/ThemeProvider';
import type { MainTabParamList } from '../navigation/types';
import { computeTaskMetrics } from '../services/taskListUtils';
import { useTaskData } from '../services/TaskDataContext';

function StatTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  const { colors, fonts } = useTheme();
  return (
    <LinearGradient
      colors={[colors.surfaceMuted, `${colors.surface}00`]}
      style={[styles.tile, { borderColor: colors.border }]}
    >
      <Text style={[styles.tileLabel, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
        {label}
      </Text>
      <Text style={[styles.tileValue, { color: colors.text, fontFamily: fonts.displayBold }]}>
        {value}
      </Text>
      {sub ? (
        <Text style={[styles.tileSub, { color: colors.textMuted, fontFamily: fonts.body }]}>
          {sub}
        </Text>
      ) : null}
    </LinearGradient>
  );
}

export default function StatsScreen() {
  const navigation =
    useNavigation<BottomTabNavigationProp<MainTabParamList, 'Stats'>>();
  const { tasks } = useTaskData();
  const { colors, fonts } = useTheme();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => <HeaderAddButton />,
    });
  }, [navigation]);

  const m = useMemo(() => computeTaskMetrics(tasks), [tasks]);

  return (
    <ScreenScaffold scroll>
      <Text style={[styles.lead, { color: colors.textMuted, fontFamily: fonts.body }]}>
        Operational snapshot tailored for reviews, demos, and executive check-ins.
      </Text>

      <View style={styles.grid}>
        <StatTile
          label="Completion rate"
          value={`${m.completionRate}%`}
          sub={`${m.done} of ${m.total} closed`}
        />
        <StatTile label="Still active" value={m.active} sub="Across every lane" />
        <StatTile
          label="Overdue pressure"
          value={m.overdue}
          sub="Needs reschedule or closure"
        />
        <StatTile
          label="Due this week"
          value={m.dueThisWeek}
          sub="Including today through +7 days"
        />
      </View>

      <LinearGradient
        colors={[colors.primaryMuted, `${colors.surface}00`]}
        style={[styles.heroCard, { borderColor: colors.border }]}
      >
        <Text style={[styles.heroCaption, { color: colors.primary, fontFamily: fonts.displayRegular }]}>
          Pipeline health
        </Text>
        <Text style={[styles.hero, { color: colors.primary, fontFamily: fonts.displayBold }]}>
          {m.total === 0 ? '—' : `${m.completionRate}%`}
        </Text>
        <Text style={[styles.caption, { color: colors.textMuted, fontFamily: fonts.bodyMedium }]}>
          {m.total === 0
            ? 'Import or create commitments to illuminate trends.'
            : `${m.done} delivered · ${m.active} underway`}
        </Text>
      </LinearGradient>

      <Text style={[styles.footnote, { color: colors.textMuted, fontFamily: fonts.body }]}>
        Figures refresh live from Cloud Firestore. Ideal for stakeholder walkthroughs and App Store screenshots.
      </Text>
    </ScreenScaffold>
  );
}

const styles = StyleSheet.create({
  lead: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
    opacity: 0.95,
  },
  grid: {
    gap: 12,
    marginBottom: 20,
  },
  tile: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 2,
    overflow: 'hidden',
  },
  tileLabel: {
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 6,
    opacity: 0.92,
  },
  tileValue: {
    fontSize: 34,
    letterSpacing: -0.8,
    lineHeight: 38,
  },
  tileSub: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.92,
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    paddingVertical: 28,
    overflow: 'hidden',
  },
  heroCaption: {
    fontSize: 15,
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  hero: {
    fontSize: 52,
    letterSpacing: -2,
    lineHeight: 58,
    textAlign: 'center',
  },
  caption: {
    marginTop: 10,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 20,
    letterSpacing: 0.25,
    opacity: 0.94,
  },
  footnote: {
    marginTop: 28,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 8,
    opacity: 0.88,
    letterSpacing: 0.2,
  },
});
