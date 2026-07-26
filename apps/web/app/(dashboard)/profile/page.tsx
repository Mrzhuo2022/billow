"use client";

import clsx from "clsx";
import {
  Bell,
  BellOff,
  Check,
  Languages,
  Mail,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useCurrency } from "@/hooks/use-currency";
import {
  LANGUAGE_OPTIONS,
  REMINDER_CHANNEL_OPTIONS,
  THEME_OPTIONS,
  useSettings,
  type LanguageOption,
  type ReminderChannelOption,
  type ThemeOption,
} from "@/hooks/use-settings";
import { useSubscriptions } from "@/hooks/use-subscriptions";
import { createTranslator, type TranslationKeys } from "@/i18n";
import { authClient } from "@/lib/auth-client";
import {
  getNotificationPermission,
  isNotificationSupported,
  requestNotificationPermission,
  type NotificationPermission,
} from "@/lib/notifications/browser-notification";
import {
  CURRENCY_LABEL_MAP,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_CURRENCIES,
} from "@/lib/subscriptions/constants";

const CATEGORY_LABEL_MAP = SUBSCRIPTION_CATEGORIES.reduce<Record<string, string>>((map, category) => {
  map[category.value] = category.label;
  return map;
}, {});

const CATEGORY_TRANSLATION_KEYS: Record<string, TranslationKeys<"common">> = {
  work: "categoryLabelWork",
  ops: "categoryLabelOps",
  finance: "categoryLabelFinance",
  growth: "categoryLabelGrowth",
  media: "categoryLabelMedia",
  ai: "categoryLabelAi",
  personal: "categoryLabelPersonal",
  custom: "categoryLabelCustom",
  other: "categoryLabelOther",
};

const CURRENCY_TRANSLATION_KEYS: Record<(typeof SUBSCRIPTION_CURRENCIES)[number], TranslationKeys<"common">> = {
  CNY: "currencyLabelCNY",
  USD: "currencyLabelUSD",
  EUR: "currencyLabelEUR",
  HKD: "currencyLabelHKD",
  JPY: "currencyLabelJPY",
  SGD: "currencyLabelSGD",
  GBP: "currencyLabelGBP",
};

const LANGUAGE_OPTION_TRANSLATION_KEYS: Record<LanguageOption, TranslationKeys<"profile">> = {
  en: "languageOptionEnglish",
  zh: "languageOptionChinese",
};

const THEME_OPTION_TRANSLATION_KEYS: Record<ThemeOption, TranslationKeys<"profile">> = {
  system: "themeOptionSystem",
  light: "themeOptionLight",
  dark: "themeOptionDark",
};

const REMINDER_CHANNEL_TRANSLATION_KEYS: Record<ReminderChannelOption, TranslationKeys<"profile">> = {
  push: "reminderChannelPush",
  email: "reminderChannelEmail",
};

export default function ProfilePage() {
  const { data: subscriptions = [], isPending, error, refetch } = useSubscriptions();
  const { formatDate } = useCurrency();
  const currency = useSettings((state) => state.currency);
  const language = useSettings((state) => state.language);
  const theme = useSettings((state) => state.theme);
  const reminderChannels = useSettings((state) => state.reminderChannels);
  const setCurrency = useSettings((state) => state.setCurrency);
  const setLanguage = useSettings((state) => state.setLanguage);
  const setTheme = useSettings((state) => state.setTheme);
  const setReminderChannels = useSettings((state) => state.setReminderChannels);

  const { data: session } = authClient.useSession();
  const user = session?.user ?? null;

  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');

  // Initialize notification permission state on client only
  useEffect(() => {
    if (typeof window !== 'undefined' && isNotificationSupported()) {
      setNotificationPermission(getNotificationPermission());
    }
  }, []);

  const handleRequestNotificationPermission = useCallback(async () => {
    const permission = await requestNotificationPermission();
    setNotificationPermission(permission);
    
    if (permission === 'granted') {
      // Auto-enable push notifications
      if (!reminderChannels.includes('push')) {
        setReminderChannels([...reminderChannels, 'push']);
      }
    }
  }, [reminderChannels, setReminderChannels]);

  const translate = useMemo(() => createTranslator(language), [language]);

  const translateCommon = useCallback(
    (key: TranslationKeys<"common">, fallback: string, replacements?: Record<string, string | number>) =>
      translate("common", key, fallback, replacements),
    [translate],
  );

  const translateProfile = useCallback(
    (key: TranslationKeys<"profile">, fallback: string, replacements?: Record<string, string | number>) =>
      translate("profile", key, fallback, replacements),
    [translate],
  );

  const getCurrencyLabel = useCallback(
    (code: (typeof SUBSCRIPTION_CURRENCIES)[number]) => {
      const translationKey = CURRENCY_TRANSLATION_KEYS[code];
      const fallback = CURRENCY_LABEL_MAP[code] ?? code;
      return translateCommon(translationKey, fallback);
    },
    [translateCommon],
  );

  const getLanguageLabel = useCallback(
    (value: LanguageOption) => {
      const translationKey = LANGUAGE_OPTION_TRANSLATION_KEYS[value];
      const fallback = LANGUAGE_OPTIONS.find((option) => option.value === value)?.label ?? value;
      return translateProfile(translationKey, fallback);
    },
    [translateProfile],
  );

  const getThemeLabel = useCallback(
    (value: ThemeOption) => {
      const translationKey = THEME_OPTION_TRANSLATION_KEYS[value];
      const fallback = THEME_OPTIONS.find((option) => option.value === value)?.label ?? value;
      return translateProfile(translationKey, fallback);
    },
    [translateProfile],
  );

  const getReminderChannelLabel = useCallback(
    (value: ReminderChannelOption) => {
      const translationKey = REMINDER_CHANNEL_TRANSLATION_KEYS[value];
      const fallback = value === "push" ? "In-app notification" : "Email";
      return translateProfile(translationKey, fallback);
    },
    [translateProfile],
  );

  const getCategoryLabel = useCallback(
    (category: string) => {
      const translationKey = CATEGORY_TRANSLATION_KEYS[category];
      const fallback = CATEGORY_LABEL_MAP[category] ?? category;
      return translationKey ? translateCommon(translationKey, fallback) : fallback;
    },
    [translateCommon],
  );

  const counts = useMemo(() => {
    const essential = subscriptions.filter((subscription) => subscription.essential).length;
    return {
      total: subscriptions.length,
      essential,
      optional: subscriptions.length - essential,
    };
  }, [subscriptions]);

  const handleSignOut = useCallback(async () => {
    await authClient.signOut();
    window.location.href = "/sign-in";
  }, []);

  return (
    <div className="animate-in space-y-6" data-testid="profile-dashboard">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">
          {translateProfile("title", "Profile")}
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {translateProfile(
            "description",
            "Manage your Billow account, track usage stats, and prepare for multi-device sync.",
          )}
        </p>
      </header>

      {/* User account card */}
      {user && (
        <section className="section-card">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/25 to-primary/10 text-lg font-bold text-primary ring-1 ring-primary/10">
                {(user.name || user.email || "U").charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-base font-semibold">{user.name || "User"}</h2>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
            >
              {translateProfile("signOut", "Sign out")}
            </Button>
          </div>
        </section>
      )}

      {isPending ? (
        <div className="flex items-center gap-3 py-12 text-sm text-muted-foreground">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          {translateProfile("loading", "Loading your workspace…")}
        </div>
      ) : error ? (
        <div className="flex items-center justify-between rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm">
          <div className="flex flex-col gap-1">
            <span className="font-medium text-destructive">
              {translateProfile("errorMessage", "Unable to load profile data")}
            </span>
            {error.message ? (
              <span className="text-xs text-destructive/70">{error.message}</span>
            ) : null}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void refetch();
            }}
          >
            {translateCommon("retry", "Retry")}
          </Button>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-3 gap-3 sm:gap-4">
            <ProfileSummaryCard
              title={translateProfile("summaryTotal", "Total subscriptions")}
              value={counts.total.toString()}
            />
            <ProfileSummaryCard
              title={translateProfile("summaryEssential", "Essential")}
              value={counts.essential.toString()}
            />
            <ProfileSummaryCard
              title={translateProfile("summaryOptional", "Optional")}
              value={counts.optional.toString()}
            />
          </section>

          <section className="section-card">
            <h2 className="text-base font-semibold">
              {translateProfile("preferencesTitle", "Preferences")}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {translateProfile(
                "preferencesDescription",
                "Tune how Billow displays currency, language, and appearance on this device.",
              )}
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <PreferenceCard
                title={translateProfile("preferenceCurrencyTitle", "Display currency")}
                description={translateProfile(
                  "preferenceCurrencyDescription",
                  "Choose the currency used when normalizing subscription totals.",
                )}
              >
                <select
                  value={currency}
                  onChange={(event) =>
                    setCurrency((event.target as HTMLSelectElement).value as (typeof SUBSCRIPTION_CURRENCIES)[number])
                  }
                  className="form-input cursor-pointer appearance-none px-3 py-2 text-sm"
                >
                  {SUBSCRIPTION_CURRENCIES.map((option) => (
                    <option key={option} value={option}>
                      {getCurrencyLabel(option)}
                    </option>
                  ))}
                </select>
              </PreferenceCard>

              <PreferenceCard
                title={translateProfile("preferenceLanguageTitle", "Language")}
                description={translateProfile(
                  "preferenceLanguageDescription",
                  "Switch between English and Simplified Chinese UI copy.",
                )}
              >
                <Segmented<LanguageOption>
                  value={language}
                  onChange={setLanguage}
                  options={LANGUAGE_OPTIONS.map((option) => ({
                    value: option.value,
                    label: getLanguageLabel(option.value),
                    icon: Languages,
                  }))}
                />
              </PreferenceCard>

              <PreferenceCard
                title={translateProfile("preferenceThemeTitle", "Theme")}
                description={translateProfile(
                  "preferenceThemeDescription",
                  "Set a fixed color theme or follow your system preference.",
                )}
              >
                <Segmented<ThemeOption>
                  value={theme}
                  onChange={setTheme}
                  options={THEME_OPTIONS.map((option) => ({
                    value: option.value,
                    label: getThemeLabel(option.value),
                    icon:
                      option.value === "light"
                        ? Sun
                        : option.value === "dark"
                          ? Moon
                          : Monitor,
                  }))}
                />
              </PreferenceCard>

              <PreferenceCard
                title={translateProfile("reminderChannelTitle", "Reminder channels")}
                description={translateProfile(
                  "reminderChannelDescription",
                  "Choose how Billow should notify you before renewals.",
                )}
              >
                <div className="flex flex-col gap-3">
                  {/* Notification permission status */}
                  {isNotificationSupported() && reminderChannels.includes('push') && (
                    <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2">
                      {notificationPermission === 'granted' && (
                        <p className="flex items-center gap-1.5 text-xs text-success">
                          <Check className="h-3.5 w-3.5 shrink-0" />
                          {translateProfile("notificationGranted", "Browser notifications enabled")}
                        </p>
                      )}
                      {notificationPermission === 'denied' && (
                        <p className="flex items-center gap-1.5 text-xs text-destructive">
                          <BellOff className="h-3.5 w-3.5 shrink-0" />
                          {translateProfile(
                            "notificationDenied",
                            "Notifications blocked. Please enable them in your browser settings.",
                          )}
                        </p>
                      )}
                      {notificationPermission === 'default' && (
                        <div className="flex items-center justify-between gap-2">
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Bell className="h-3.5 w-3.5 shrink-0" />
                            {translateProfile(
                              "notificationDefault",
                              "Grant permission to receive push notifications",
                            )}
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleRequestNotificationPermission}
                            className="h-7 text-xs"
                          >
                            {translateProfile("notificationEnable", "Enable")}
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Reminder channel selection */}
                  <div className="flex flex-col gap-2">
                    {REMINDER_CHANNEL_OPTIONS.map((channel) => {
                      const checked = reminderChannels.includes(channel);
                      const inputId = `reminder-channel-${channel}`;
                      const isPush = channel === 'push';
                      const needsPermission = isPush && notificationPermission !== 'granted';
                      const ChannelIcon = isPush ? Smartphone : Mail;

                      return (
                        <label
                          key={channel}
                          htmlFor={inputId}
                          className={clsx(
                            "flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-sm transition-all duration-200",
                            checked
                              ? "border-primary/40 bg-primary/5"
                              : "border-border/40 bg-muted/20 hover:bg-muted/40",
                          )}
                        >
                          <span className="flex flex-1 items-center gap-2">
                            <ChannelIcon className="h-4 w-4 text-muted-foreground" />
                            {getReminderChannelLabel(channel)}
                            {isPush && needsPermission && (
                              <span className="text-xs text-muted-foreground">
                                {translateProfile("notificationNeedsPermission", "(needs permission)")}
                              </span>
                            )}
                          </span>
                          <input
                            id={inputId}
                            type="checkbox"
                            checked={checked}
                            onChange={(event) => {
                              const newChecked = event.target.checked;

                              if (newChecked) {
                                if (isPush && notificationPermission === 'default') {
                                  handleRequestNotificationPermission();
                                } else {
                                  setReminderChannels([...new Set([...reminderChannels, channel])]);
                                }
                              } else {
                                setReminderChannels(reminderChannels.filter((value) => value !== channel));
                              }
                            }}
                            className="h-4 w-4 cursor-pointer accent-primary"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              </PreferenceCard>
            </div>
          </section>

          <section className="section-card">
            <h2 className="text-base font-semibold">
              {translateProfile("recentTitle", "Recent subscriptions")}
            </h2>
            {subscriptions.length === 0 ? (
              <p className="mt-2 text-muted-foreground">
                {translateProfile(
                  "recentEmpty",
                  "No subscriptions yet. Add one from the Home tab to populate this section.",
                )}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border/30">
                {subscriptions.slice(0, 5).map((subscription) => (
                  <li key={subscription.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {subscription.name || translateCommon("subscriptionFallback", "Subscription")}
                      </p>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        {getCategoryLabel(subscription.category)}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {translateProfile(
                        "recentNextRenewal",
                        "Next renewal: {{date}}",
                        { date: formatDate(subscription.nextRenewalAt ?? undefined) },
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

type ProfileSummaryCardProps = {
  title: string;
  value: string;
};

function ProfileSummaryCard({ title, value }: ProfileSummaryCardProps) {
  return (
    <article className="stat-card">
      <h2 className="text-xs font-medium text-muted-foreground">{title}</h2>
      <p className="mt-3 text-2xl font-bold tracking-tight">{value}</p>
    </article>
  );
}

type PreferenceCardProps = {
  title: string;
  description: string;
  children: ReactNode;
};

function PreferenceCard({ title, description, children }: PreferenceCardProps) {
  return (
    <div className="rounded-xl border border-border/40 bg-card/50 p-4 backdrop-blur-sm transition-all duration-200 hover:border-border/60 hover:bg-card/70 hover:shadow-sm">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  icon?: LucideIcon;
};

type SegmentedProps<T extends string> = {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
};

/**
 * Pill-style segmented control — the same affordance the Home filter bar's
 * list/grid toggle uses. Replaces the native OS <select> dropdowns so the
 * preferences read like the rest of the app instead of a system form.
 */
function Segmented<T extends string>({ value, options, onChange }: SegmentedProps<T>) {
  return (
    <div className="flex rounded-xl border border-border/50 bg-muted/30 p-1">
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={clsx(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all duration-200",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
