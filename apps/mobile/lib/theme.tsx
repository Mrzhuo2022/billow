import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSettingsStore, type ThemeOption } from '@/store/settings';

export type ColorScheme = 'light' | 'dark';

// "Ink & stone" palette shared with the web app (apps/web/app/globals.css):
// warm neutral greys with a near-black / porcelain accent instead of a
// saturated brand hue, so both clients read as one quiet, editorial product.
export const colors = {
  light: {
    background: '#f8f7f5', // hsl(40 14% 97%)
    card: '#ffffff',
    text: '#1d1917', // hsl(24 12% 10%)
    textSecondary: '#77706a', // hsl(25 6% 44%)
    textMuted: '#a39c96',
    border: '#e0dedb', // hsl(38 9% 87%)
    borderLight: '#edecea',
    primary: '#221e1b', // ink — hsl(24 12% 12%)
    primaryLight: '#eceae7',
    danger: '#bb2f2f', // hsl(0 60% 46%)
    warning: '#ca7d14', // hsl(34 80% 44%)
    success: '#2f7d5f', // hsl(160 45% 34%)
    headerBg: '#ffffff',
  },
  dark: {
    background: '#110f0e', // hsl(24 10% 6%)
    card: '#1c1a18', // hsl(26 9% 10%)
    text: '#efedea', // hsl(40 12% 93%)
    textSecondary: '#98938c', // hsl(30 6% 58%)
    textMuted: '#6e6963',
    border: '#2f2c29', // hsl(26 8% 17%)
    borderLight: '#1c1a18',
    primary: '#edeae4', // porcelain — hsl(40 16% 92%)
    primaryLight: '#33302c',
    danger: '#cd4f4f', // hsl(0 55% 55%)
    warning: '#dfa03e', // hsl(36 75% 58%)
    success: '#54b491', // hsl(160 40% 52%)
    headerBg: '#161412',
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
