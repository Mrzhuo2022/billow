"use client";

import clsx from "clsx";

import { ICON_SELECTIONS, ICON_TRANSLATION_KEYS } from "../_constants";

import type { CommonTranslator, IconSelection } from "../_constants";

type IconPickerProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  testId?: string;
  translateCommon: CommonTranslator;
};

export const IconPicker = ({ id, value, onChange, testId, translateCommon }: IconPickerProps) => {
  const getOptionLabel = (optionValue: string, fallback: string) => {
    const translationKey = ICON_TRANSLATION_KEYS[optionValue];
    if (translationKey) {
      return translateCommon(translationKey, fallback);
    }
    return fallback;
  };

  const matchingOption = ICON_SELECTIONS.find((option: IconSelection) => option.value === value);
  const activeLabel = matchingOption
    ? getOptionLabel(matchingOption.value, matchingOption.label)
    : value === 'auto'
      ? translateCommon('iconLabelAuto', 'Auto (Follow category)')
      : getOptionLabel(value, value);

  return (
    <div className="group rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-4 shadow-sm transition-all duration-300 hover:shadow-md hover:border-border/60 focus-within:border-primary/60 focus-within:shadow-glow">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span
            id={id}
            className="text-[11px] font-semibold uppercase tracking-[0.28em] text-muted-foreground transition-colors duration-300 group-focus-within:text-primary"
          >
            {translateCommon('iconFieldLabel', 'Icon')}
          </span>
        </div>
        <span className="rounded-full bg-muted/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground shadow-sm">
          {activeLabel}
        </span>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={id}
        data-testid={testId}
        className="mt-4 flex flex-wrap gap-2"
      >
        {ICON_SELECTIONS.map(({ value: optionValue, label, Icon }: IconSelection) => {
          const selected = optionValue === value;
          const optionLabel = getOptionLabel(optionValue, label);
          return (
            <button
              key={optionValue}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(optionValue)}
              className={clsx(
                "flex h-11 w-11 items-center justify-center rounded-xl border transition-all duration-200",
                selected
                  ? "border-primary/70 bg-primary/15 text-primary shadow-[0_18px_32px_-18px_rgba(79,70,229,0.55)]"
                  : "border-border/40 bg-card/70 backdrop-blur-sm text-muted-foreground hover:border-primary/50 hover:text-primary",
              )}
              title={optionLabel}
              aria-label={optionLabel}
            >
              <Icon className="h-5 w-5" />
              <span className="sr-only">{optionLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
