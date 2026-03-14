"use client";

import clsx from "clsx";

import {
  CATEGORY_TRANSLATION_KEYS,
  RENEWAL_LABELS,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_CURRENCIES,
  getCurrencySymbol,
} from "../_constants";

import { IconPicker } from "./icon-picker";

import type {
  CommonTranslator,
  HomeTranslator,
  ReminderOption,
  RenewalLanguageKey,
  Subscription,
  SubscriptionCategoryOption,
  SubscriptionCurrencyCode,
  SubscriptionFormValues,
} from "../_constants";
import type { ChangeEvent, FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";



type EditDialogProps = {
  editing: Subscription | null;
  editValues: SubscriptionFormValues;
  onEditChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onEditIconSelect: (value: string) => void;
  onEditReminderSelect: (leadTimeDays: number | null) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  reminderOptions: ReminderOption[];
  translateHome: HomeTranslator;
  translateCommon: CommonTranslator;
  language: string;
};

export const EditDialog = ({
  editing,
  editValues,
  onEditChange,
  onEditIconSelect,
  onEditReminderSelect,
  onClose,
  onSubmit,
  reminderOptions,
  translateHome,
  translateCommon,
  language,
}: EditDialogProps) => {
  const renewalLanguage: RenewalLanguageKey = language === 'zh' ? 'zh' : 'en';

  return (
    <Dialog open={!!editing} onOpenChange={(open: boolean) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {translateHome('dialogEditTitle', 'Edit subscription')}
          </DialogTitle>
          <DialogDescription>
            {translateHome('dialogEditDescription', 'Update the details and save your changes.')}
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={onSubmit}>
          <div className="flex flex-wrap gap-4">
            <label className="grid min-w-[240px] flex-1 gap-1 text-sm font-medium">
              {translateCommon('name', 'Name')}
              <input name="name" type="text" value={editValues.name} onChange={onEditChange} className="rounded-xl border border-border/60 bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-primary focus:ring focus:ring-primary/40" />
            </label>
            <label className="grid min-w-[200px] flex-1 gap-1 text-sm font-medium">
              {translateCommon('category', 'Category')}
              <select name="category" value={editValues.category} onChange={onEditChange} className="rounded-xl border border-border/60 bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-primary focus:ring focus:ring-primary/40">
                {SUBSCRIPTION_CATEGORIES.map((c: SubscriptionCategoryOption) => {
                  const translationKey = CATEGORY_TRANSLATION_KEYS[c.value];
                  const label = translationKey ? translateCommon(translationKey, c.label) : c.label;
                  return (
                    <option key={c.value} value={c.value}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </label>
          </div>
          <IconPicker
            id="edit-subscription-icon"
            value={editValues.icon}
            onChange={onEditIconSelect}
            translateCommon={translateCommon}
          />
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            <label className="grid min-w-0 gap-1 text-sm font-medium">
              {translateCommon('amount', 'Amount')}
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
                  {getCurrencySymbol(editValues.currency)}
                </span>
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={editValues.amount}
                  onChange={onEditChange}
                  className="w-full rounded-xl border border-border/60 bg-background pl-9 pr-3 py-2 text-sm shadow-sm outline-none focus:border-primary focus:ring focus:ring-primary/40"
                />
              </div>
            </label>
            <label className="grid min-w-0 gap-1 text-sm font-medium">
              {translateCommon('currency', 'Currency')}
              <select name="currency" value={editValues.currency} onChange={onEditChange} className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-primary focus:ring focus:ring-primary/40">
                {SUBSCRIPTION_CURRENCIES.map((cur: SubscriptionCurrencyCode) => (<option key={cur} value={cur}>{cur}</option>))}
              </select>
            </label>
            <label className="grid min-w-0 gap-1 text-sm font-medium">
              {translateCommon('renewalType', 'Renewal type')}
              <select name="renewalType" value={editValues.renewalType} onChange={onEditChange} className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-primary focus:ring focus:ring-primary/40">
                <option value="monthly">{RENEWAL_LABELS.monthly[renewalLanguage]}</option>
                <option value="quarterly">{RENEWAL_LABELS.quarterly[renewalLanguage]}</option>
                <option value="semiannual">{RENEWAL_LABELS.semiannual[renewalLanguage]}</option>
                <option value="annual">{RENEWAL_LABELS.annual[renewalLanguage]}</option>
                <option value="custom">{RENEWAL_LABELS.custom[renewalLanguage]}</option>
              </select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid min-w-0 gap-1 text-sm font-medium">
              {translateCommon('startDate', 'Start date')}
              <input name="startedAt" type="date" value={editValues.startedAt} onChange={onEditChange} className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-primary focus:ring focus:ring-primary/40" />
            </label>
            <label className="grid min-w-0 gap-1 text-sm font-medium">
              {translateCommon('nextRenewal', 'Next renewal')}
              <input name="nextRenewalAt" type="date" value={editValues.nextRenewalAt} onChange={onEditChange} className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm shadow-sm outline-none focus:border-primary focus:ring focus:ring-primary/40" />
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input name="essential" type="checkbox" checked={editValues.essential} onChange={onEditChange} className="h-4 w-4 rounded border-border/60 text-primary focus:ring-primary/40" />
              {translateHome('dialogEssentialLabel', 'Mark as essential')}
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input name="autoRenewal" type="checkbox" checked={editValues.autoRenewal} onChange={onEditChange} className="h-4 w-4 rounded border-border/60 text-primary focus:ring-primary/40" />
              <span>{translateHome('dialogAutoRenewalLabel', 'Auto-renewal')}</span>
            </label>
          </div>
          <div
            className="grid gap-2 rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  {translateHome('reminderSectionTitle', 'Renewal reminders')}
                </span>
                <p className="text-xs text-muted-foreground">
                  {translateHome('reminderSectionDescription', 'Pick when Billow should remind you before a renewal.')}
                </p>
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {translateHome('reminderSectionSubtitle', 'Choose timing')}
              </span>
            </div>
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="radiogroup"
              aria-label={translateHome('reminderSectionTitle', 'Renewal reminders')}
              data-testid="edit-subscription-form-reminder"
            >
              {reminderOptions.map((option) => {
                const selected = editValues.reminderLeadTimeDays === option.leadTimeDays;
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onEditReminderSelect(option.leadTimeDays)}
                    className={clsx(
                      'rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                      selected
                        ? 'border-primary bg-primary/15 text-primary shadow-sm'
                        : 'border-border/40 bg-card/70 backdrop-blur-sm text-muted-foreground hover:border-primary/50 hover:text-primary',
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {translateCommon('cancel', 'Cancel')}
            </Button>
            <Button type="submit">
              {translateCommon('saveChanges', 'Save changes')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
