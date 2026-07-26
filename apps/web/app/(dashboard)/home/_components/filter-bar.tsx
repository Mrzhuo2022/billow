"use client";

import clsx from "clsx";
import { LayoutGrid, List } from "lucide-react";

import { CATEGORY_TRANSLATION_KEYS, SUBSCRIPTION_CATEGORIES } from "../_constants";

import type { CommonTranslator, HomeTranslator, SubscriptionCategoryOption } from "../_constants";

import { Button } from "@/components/ui/button";

export type ViewMode = "list" | "grid";

type FilterBarProps = {
  categoryFilter: string;
  setCategoryFilter: (value: string) => void;
  onlyEssential: boolean;
  setOnlyEssential: (value: boolean) => void;
  isFormOpen: boolean;
  onToggleForm: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  translateHome: HomeTranslator;
  translateCommon: CommonTranslator;
};

export const FilterBar = ({
  categoryFilter,
  setCategoryFilter,
  onlyEssential,
  setOnlyEssential,
  isFormOpen,
  onToggleForm,
  viewMode,
  onViewModeChange,
  translateHome,
  translateCommon,
}: FilterBarProps) => (
  <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={categoryFilter}
        onChange={(event) => setCategoryFilter((event.target as HTMLSelectElement).value)}
        aria-label={translateHome('filterByCategoryAria', 'Filter by category')}
        className="rounded-full border border-border/40 bg-card/80 backdrop-blur-sm px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm transition-colors hover:border-primary/60 focus:border-primary focus:outline-none"
      >
        <option value="all">{translateCommon('allCategories', 'All categories')}</option>
        {SUBSCRIPTION_CATEGORIES.map((category: SubscriptionCategoryOption) => {
          const translationKey = CATEGORY_TRANSLATION_KEYS[category.value];
          const label = translationKey ? translateCommon(translationKey, category.label) : category.label;
          return (
            <option key={category.value} value={category.value}>
              {label}
            </option>
          );
        })}
      </select>
      <label className="flex items-center gap-1.5 rounded-full border border-border/40 bg-card/80 backdrop-blur-sm px-3 py-1.5 text-xs font-medium shadow-sm transition-colors hover:border-primary/60">
        <input
          type="checkbox"
          checked={onlyEssential}
          onChange={(event) => setOnlyEssential(event.target.checked)}
          className="h-3.5 w-3.5 rounded border-border/60 text-primary focus:ring-primary/40"
        />
        {translateHome('filterEssentialOnly', 'Essential only')}
      </label>
      <div className="flex items-center rounded-full border border-border/40 bg-card/80 backdrop-blur-sm p-0.5 shadow-sm">
        <button
          type="button"
          onClick={() => onViewModeChange("list")}
          aria-label={translateHome('viewList', 'List view')}
          className={clsx(
            "rounded-full p-1.5 transition-all duration-200",
            viewMode === "list"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange("grid")}
          aria-label={translateHome('viewGrid', 'Grid view')}
          className={clsx(
            "rounded-full p-1.5 transition-all duration-200",
            viewMode === "grid"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
    <Button onClick={onToggleForm} aria-expanded={isFormOpen} size="sm" className="w-full sm:w-auto sm:self-end">
      {isFormOpen
        ? translateHome('closeForm', 'Close form')
        : translateCommon('addSubscription', 'Add subscription')}
    </Button>
  </section>
);
