import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import type { LuxuryFonts } from '../theme/fonts';
import { luxuryFonts } from '../theme/fonts';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceMuted: string;
  elevated: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryDark: string;
  primaryMuted: string;
  primaryText: string;
  danger: string;
  success: string;
  tabBar: string;
  overlay: string;
  gradientStart: string;
  gradientEnd: string;
};

const STORAGE_KEY = '@bytraplan/theme-mode';

const light: ThemeColors = {
  background: '#F3EDE4',
  surface: '#FFFCF8',
  surfaceMuted: '#F8F4ED',
  elevated: '#FFFFFF',
  text: '#1A1612',
  textMuted: '#6B6560',
  border: 'rgba(90, 78, 64, 0.12)',
  primary: '#A67C52',
  primaryDark: '#7D5E3D',
  primaryMuted: 'rgba(166, 124, 82, 0.14)',
  primaryText: '#FFFCF8',
  danger: '#B4534A',
  success: '#3D6B52',
  tabBar: '#FFFCF8',
  overlay: 'rgba(26, 22, 18, 0.45)',
  gradientStart: '#EFE6D8',
  gradientEnd: '#FAF6F0',
};

const dark: ThemeColors = {
  background: '#0A0908',
  surface: '#151311',
  surfaceMuted: '#1C1916',
  elevated: '#232019',
  text: '#F5F0E8',
  textMuted: '#9C958C',
  border: 'rgba(201, 162, 39, 0.14)',
  primary: '#C9A84C',
  primaryDark: '#9A7B32',
  primaryMuted: 'rgba(201, 168, 76, 0.12)',
  primaryText: '#141210',
  danger: '#E07A6E',
  success: '#7CB69D',
  tabBar: '#10100E',
  overlay: 'rgba(0, 0, 0, 0.72)',
  gradientStart: '#100E0C',
  gradientEnd: '#1A1714',
};

type ThemeContextValue = {
  colors: ThemeColors;
  fonts: LuxuryFonts;
  rawMode: ThemeMode;
  effectiveDark: boolean;
  setMode: (m: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemDark = useColorScheme() === 'dark';
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        setModeState(stored);
      }
    });
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next);
  }, []);

  const effectiveDark = mode === 'dark' ? true : mode === 'light' ? false : systemDark;
  const colors = useMemo(() => (effectiveDark ? dark : light), [effectiveDark]);

  const value = useMemo(
    () => ({
      colors,
      fonts: luxuryFonts,
      rawMode: mode,
      effectiveDark,
      setMode,
    }),
    [colors, effectiveDark, mode, setMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
