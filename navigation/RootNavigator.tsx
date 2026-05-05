import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { LuxeScreenBg } from '../components/LuxeScreenBg';
import { useTheme } from '../components/ThemeProvider';
import { useAuth } from '../services/AuthContext';
import { TaskDataProvider } from '../services/TaskDataContext';
import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';

export function RootNavigator() {
  const { user, ready, configError } = useAuth();
  const { colors, fonts, effectiveDark } = useTheme();

  const navTheme = useMemo(() => {
    const base = effectiveDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.gradientEnd,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: colors.primary,
      },
    };
  }, [colors, effectiveDark]);

  if (!ready) {
    return (
      <LuxeScreenBg>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </LuxeScreenBg>
    );
  }

  if (configError) {
    return (
      <LuxeScreenBg>
        <View style={[styles.center, { padding: 24 }]}>
          <Text style={[styles.errTitle, { color: colors.text, fontFamily: fonts.displayBold }]}>
            Setup
          </Text>
          <Text style={[styles.errBody, { color: colors.textMuted, fontFamily: fonts.body }]}>
            {configError}
          </Text>
        </View>
      </LuxeScreenBg>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      {user ? (
        <TaskDataProvider>
          <MainNavigator />
        </TaskDataProvider>
      ) : (
        <AuthNavigator />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errTitle: { fontSize: 28, letterSpacing: -0.5, marginBottom: 12 },
  errBody: { fontSize: 16, textAlign: 'center', lineHeight: 24 },
});
