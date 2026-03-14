"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import { SUBSCRIPTION_CURRENCIES } from "@/lib/subscriptions/constants";

const REMINDER_CHANNELS = ["push", "email"] as const;
export type ReminderChannelOption = (typeof REMINDER_CHANNELS)[number];

const SETTINGS_STORAGE_KEY = "billow-settings";
const LEGACY_SETTINGS_STORAGE_KEY = "submanager-settings";

export const LANGUAGE_OPTIONS = [
  { value: "en" as const, label: "English" },
  { value: "zh" as const, label: "简体中文" },
];

export const THEME_OPTIONS = [
  { value: "system" as const, label: "Follow system" },
  { value: "light" as const, label: "Light" },
  { value: "dark" as const, label: "Dark" },
];

type CurrencyOption = (typeof SUBSCRIPTION_CURRENCIES)[number];
export type LanguageOption = (typeof LANGUAGE_OPTIONS)[number]["value"];
export type ThemeOption = (typeof THEME_OPTIONS)[number]["value"];

type SettingsState = {
  currency: CurrencyOption;
  language: LanguageOption;
  theme: ThemeOption;
  reminderChannels: ReminderChannelOption[];
  setCurrency: (currency: CurrencyOption) => void;
  setLanguage: (language: LanguageOption) => void;
  setTheme: (theme: ThemeOption) => void;
  setReminderChannels: (channels: ReminderChannelOption[]) => void;
};

const DEFAULT_SETTINGS: Pick<SettingsState, "currency" | "language" | "theme" | "reminderChannels"> = {
  currency: "CNY",
  language: "en",
  theme: "system",
  reminderChannels: [...REMINDER_CHANNELS],
};

const LANGUAGE_VALUES = LANGUAGE_OPTIONS.map((option) => option.value);
const THEME_VALUES = THEME_OPTIONS.map((option) => option.value);
const REMINDER_CHANNEL_VALUES = [...REMINDER_CHANNELS];

const isString = (value: unknown): value is string => typeof value === "string";

const pickOption = <T extends string>(
  candidates: readonly unknown[],
  allowed: readonly T[],
  fallback: T,
): T => {
  for (const candidate of candidates) {
    if (isString(candidate) && (allowed as readonly string[]).includes(candidate)) {
      return candidate as T;
    }
  }
  return fallback;
};

const normalizePersistedSettings = (
  incoming: unknown,
): Pick<SettingsState, "currency" | "language" | "theme" | "reminderChannels"> => {
  if (!incoming || typeof incoming !== "object") {
    return { ...DEFAULT_SETTINGS };
  }

  const record = incoming as Record<string, unknown>;

  const normalizedCurrencyCandidates = [
    record.currency,
    record.preferredCurrency,
    record.currencyCode,
  ].map((candidate) => {
    if (!isString(candidate)) {
      return candidate;
    }
    return candidate.toUpperCase();
  });

  const currency = pickOption<CurrencyOption>(
    normalizedCurrencyCandidates,
    SUBSCRIPTION_CURRENCIES,
    DEFAULT_SETTINGS.currency,
  );

  const normalizedLanguageCandidates = [
    record.language,
    record.locale,
    record.lang,
  ].map((candidate) => {
    if (!isString(candidate)) {
      return candidate;
    }
    const lowerValue = candidate.toLowerCase();
    if (lowerValue.startsWith("zh")) {
      return "zh" as LanguageOption;
    }
    if (lowerValue.startsWith("en")) {
      return "en" as LanguageOption;
    }
    return candidate;
  });

  const language = pickOption<LanguageOption>(
    normalizedLanguageCandidates,
    LANGUAGE_VALUES,
    DEFAULT_SETTINGS.language,
  );

  const normalizedThemeCandidates = [
    record.theme,
    record.mode,
    record.appearance,
    record.colorScheme,
    record.preferredTheme,
  ].map((candidate) => {
    if (!isString(candidate)) {
      return candidate;
    }
    const lowerValue = candidate.toLowerCase();
    if (lowerValue === "auto" || lowerValue === "automatic") {
      return "system" as ThemeOption;
    }
    return lowerValue;
  });

  const theme = pickOption<ThemeOption>(
    normalizedThemeCandidates,
    THEME_VALUES,
    DEFAULT_SETTINGS.theme,
  );

  const normalizedReminderChannelsCandidates = [
    record.reminderChannels,
    record.notificationChannels,
    record.alertChannels,
  ];

  let reminderChannels: ReminderChannelOption[] | undefined;

  for (const candidate of normalizedReminderChannelsCandidates) {
    if (Array.isArray(candidate)) {
      const filtered = candidate
        .filter((value): value is string => typeof value === "string")
        .map((value) => value.toLowerCase())
        .filter((value): value is ReminderChannelOption =>
          (REMINDER_CHANNEL_VALUES as readonly string[]).includes(value),
        );
      reminderChannels = Array.from(new Set(filtered)) as ReminderChannelOption[];
      break;
    }
  }

  return { currency, language, theme, reminderChannels: reminderChannels ?? DEFAULT_SETTINGS.reminderChannels };
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setCurrency: (currency) => set({ currency }),
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setReminderChannels: (channels) =>
        set({ reminderChannels: Array.from(new Set(channels)) }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => {
        const storage = localStorage;

        try {
          const legacyValue = storage.getItem(LEGACY_SETTINGS_STORAGE_KEY);
          const hasMigrated = storage.getItem(SETTINGS_STORAGE_KEY);

          if (legacyValue && !hasMigrated) {
            storage.setItem(SETTINGS_STORAGE_KEY, legacyValue);
          }

          if (legacyValue) {
            storage.removeItem(LEGACY_SETTINGS_STORAGE_KEY);
          }
        } catch {
          // Ignore storage migration errors.
        }

        return storage;
      }),
      partialize: (state) => ({
        currency: state.currency,
        language: state.language,
        theme: state.theme,
        reminderChannels: state.reminderChannels,
      }),
      migrate: (persistedState, _version) => normalizePersistedSettings(persistedState),
    },
  ),
);

export const LANGUAGE_LOCALE_MAP: Record<LanguageOption, string> = {
  en: "en-US",
  zh: "zh-CN",
};

export const SETTINGS_DEFAULTS = DEFAULT_SETTINGS;
export const REMINDER_CHANNEL_OPTIONS = REMINDER_CHANNELS;
