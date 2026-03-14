import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SubscriptionCurrency, ReminderChannel } from '@/lib/constants';

export type ThemeOption = 'system' | 'light' | 'dark';

type SettingsState = {
  language: 'en' | 'zh';
  currency: SubscriptionCurrency;
  theme: ThemeOption;
  reminderChannels: ReminderChannel[];
  setLanguage: (language: 'en' | 'zh') => void;
  setCurrency: (currency: SubscriptionCurrency) => void;
  setTheme: (theme: ThemeOption) => void;
  setReminderChannels: (channels: ReminderChannel[]) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'zh',
      currency: 'CNY',
      theme: 'system' as ThemeOption,
      reminderChannels: [] as ReminderChannel[],
      setLanguage: (language) => set({ language }),
      setCurrency: (currency) => set({ currency }),
      setTheme: (theme) => set({ theme }),
      setReminderChannels: (reminderChannels) => set({ reminderChannels }),
    }),
    {
      name: 'billow-settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
