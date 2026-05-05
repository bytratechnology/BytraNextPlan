import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from './ThemeProvider';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
}: Props) {
  const { colors, fonts } = useTheme();

  if (variant === 'primary') {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={disabled || loading}
        onPress={onPress}
        style={({ pressed }) => [
          styles.primaryShell,
          style,
          (disabled || loading) && styles.dim,
          pressed && !disabled && !loading && styles.pressed,
        ]}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.primaryFill}
        >
          {loading ? (
            <ActivityIndicator color={colors.primaryText} />
          ) : (
            <Text style={[styles.primaryLabel, { color: colors.primaryText, fontFamily: fonts.bodySemiBold }]}>
              {label}
            </Text>
          )}
        </LinearGradient>
      </Pressable>
    );
  }

  const bg =
    variant === 'danger'
      ? `${colors.danger}18`
      : variant === 'secondary'
        ? colors.surfaceMuted
        : 'transparent';

  const textColor = variant === 'danger' ? colors.danger : colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: bg, borderColor: colors.border },
        variant === 'ghost' && styles.ghost,
        variant !== 'ghost' && variant === 'secondary' && styles.bordered,
        variant === 'danger' && { borderWidth: StyleSheet.hairlineWidth, borderColor: `${colors.danger}40` },
        (disabled || loading) && styles.dim,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor, fontFamily: fonts.bodySemiBold }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primaryShell: {
    minHeight: 52,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 5,
  },
  primaryFill: {
    minHeight: 52,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontSize: 16,
    letterSpacing: 0.3,
  },
  base: {
    minHeight: 52,
    paddingHorizontal: 22,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghost: {
    borderWidth: 0,
  },
  bordered: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    fontSize: 16,
    letterSpacing: 0.2,
  },
  dim: { opacity: 0.5 },
  pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
});
