import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSettingsStore, type ThemeOption } from '@/store/settings';

export type ColorScheme = 'light' | 'dark';

export const colors = {
  light: {
    background: '#f9fafb',
    card: '#ffffff',
    text: '#111827',
    textSecondary: '#6b7280',
    textMuted: '#9ca3af',
    border: '#e5e7eb',
    borderLight: '#f3f4f6',
    primary: '#6366f1',
    primaryLight: '#ede9fe',
    danger: '#ef4444',
    warning: '#f59e0b',
    success: '#10b981',
    headerBg: '#ffffff',
  },
  dark: {
    background: '#111827',
    card: '#1f2937',
    text: '#f9fafb',
    textSecondary: '#9ca3af',
    textMuted: '#6b7280',
    border: '#374151',
    borderLight: '#1f2937',
    primary: '#818cf8',
    primaryLight: '#312e81',
    danger: '#f87171',
    warning: '#fbbf24',
    success: '#34d399',
    headerBg: '#1f2937',
  },
} as const;

export type ThemeColors = {
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderLight: string;
  primary: string;
  primaryLight: string;
  danger: string;
  warning: string;
  success: string;
  headerBg: string;
};

type ThemeContextValue = {
  scheme: ColorScheme;
  colors: ThemeColors;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextValue>({
  scheme: 'light',
  colors: colors.light,
  isDark: false,
});

export function useTheme() {
  return useContext(ThemeContext);
}

function resolveScheme(themeSetting: ThemeOption, systemScheme: string | null | undefined): ColorScheme {
  if (themeSetting === 'light' || themeSetting === 'dark') return themeSetting;
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const themeSetting = useSettingsStore((s) => s.theme);
  const systemScheme = useColorScheme();

  const value = useMemo<ThemeContextValue>(() => {
    const scheme = resolveScheme(themeSetting, systemScheme);
    return {
      scheme,
      colors: colors[scheme],
      isDark: scheme === 'dark',
    };
  }, [themeSetting, systemScheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
