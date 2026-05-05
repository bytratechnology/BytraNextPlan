import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from './ThemeProvider';

type Props = {
  title: string;
  subtitle?: string;
};

export function EmptyState({ title, subtitle }: Props) {
  const { colors, fonts } = useTheme();
  return (
    <View style={styles.box}>
      <Text style={[styles.title, { color: colors.text, fontFamily: fonts.displayRegular }]}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={[styles.sub, { color: colors.textMuted, fontFamily: fonts.body }]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    paddingVertical: 48,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  sub: {
    marginTop: 12,
    fontSize: 15,
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 24,
    opacity: 0.92,
  },
});
