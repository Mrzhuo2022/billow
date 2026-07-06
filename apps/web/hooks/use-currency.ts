"use client";

import { useCallback, useMemo } from "react";

import { LANGUAGE_LOCALE_MAP, useSettings, type LanguageOption } from "./use-settings";

import { ZH_DICTIONARY } from "@/i18n";
import { convertCurrency, safeFormatDate } from "@/lib/subscriptions/utils";


const FALLBACK_LOCALE: Record<LanguageOption, string> = {
  en: "en-US",
  zh: "zh-CN",
};

export function useCurrency() {
  const currency = useSettings((state) => state.currency);
  const language = useSettings((state) => state.language);

  const locale = useMemo(() => LANGUAGE_LOCALE_MAP[language] ?? FALLBACK_LOCALE[language], [language]);

  const formatter = useMemo(() => {
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    } catch {
      return new Intl.NumberFormat("en", {
        style: "currency",
        currency: "USD",
        currencyDisplay: "narrowSymbol",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
  }, [currency, locale]);

  const format = useCallback(
    (value: number) => {
      try {
        return formatter.format(value);
      } catch {
        return `${currency} ${value.toFixed(2)}`;
      }
    },
    [formatter, currency],
  );

  // Format a value in an arbitrary currency. Used for per-subscription display,
  // where each card shows its own currency (the conversion to the display
  // currency only happens for the aggregate totals). Lazily builds a formatter
  // per (locale, currency) pair and caches it for the lifetime of this hook.
  const formatIn = useCallback(
    (value: number, valueCurrency: string) => {
      try {
        const nf = new Intl.NumberFormat(locale, {
          style: "currency",
          currency: valueCurrency,
          currencyDisplay: "narrowSymbol",
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
        return nf.format(value);
      } catch {
        return `${valueCurrency} ${value.toFixed(2)}`;
      }
    },
    [locale],
  );

  const convert = useCallback(
    (amount: number, fromCurrency: string) => convertCurrency(amount, fromCurrency, currency),
    [currency],
  );

  const renewalFallback = useMemo(
    () => (language === "zh" ? ZH_DICTIONARY.common.noRenewalDate : "No renewal date"),
    [language],
  );

  const formatDate = useCallback(
    (value?: string) => safeFormatDate(value, locale, renewalFallback),
    [locale, renewalFallback],
  );

  return {
    currency,
    language,
    locale,
    format,
    formatIn,
    convert,
    formatDate,
  };
}
