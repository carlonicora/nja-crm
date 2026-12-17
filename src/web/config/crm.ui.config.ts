"use client";

import type { Action, ApiDataInterface, ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";
import type { ComponentType, ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { AccountInterface } from "../account/data/AccountInterface";
import type { OpportunityInterface } from "../opportunity/data/OpportunityInterface";
import type { PersonInterface } from "../person/data/PersonInterface";

/** The component's own `useTranslations()` result, narrowed to what the package calls. Declared through a
 *  method so its `values` parameter is checked bivariantly: next-intl's `t` (whose values are
 *  `string | number | Date`) can be passed where a CrmTranslate is expected. */
export type CrmTranslate = { translate(key: string, values?: Record<string, unknown>): string }["translate"];

/** An extra tab of a CRM container. `key` is the tab's stable section key (the `?section=` value). */
export interface CrmTab<T> {
  key: string;
  label: (t: CrmTranslate) => string;
  content: (record: T) => ReactNode;
  visible?: (record: T) => boolean;
  /** Modules the tab needs; RoundPageContainer drops the tab without them. */
  modules?: ModuleWithPermissions[];
  /** Action checked on `modules` (Read when absent). */
  action?: Action;
}

/** An extra button in a CRM page header. */
export interface CrmHeaderAction<T> {
  key: string;
  render: (record: T) => ReactNode;
  visible?: (record: T) => boolean;
}

export interface CrmFormSectionProps {
  form: UseFormReturn<any>;
  record?: ApiDataInterface;
  fieldPrefix?: string;
}

export interface CrmDetailSectionProps<T> {
  record: T;
}

export interface CrmOpportunityEditorSection {
  /** A hook, called unconditionally at the top of OpportunityEditor. */
  useSection: (context: {
    /** The editor's prop: undefined for the whole life of a create-mode editor. */
    opportunity?: OpportunityInterface;
    /** The deal form. */
    form: UseFormReturn<any>;
    account?: AccountInterface;
    /** Writes the deal form's `value`. */
    setValue: (cents: string) => void;
    /**
     * Whether the editor sheet is open. The editor stays mounted while closed (in the opportunity page header):
     * a section that reads data reads it while open, afresh on every open.
     */
    open: boolean;
  }) => {
    afterSource: ReactNode;
    afterNotes: ReactNode;
    isDirty: boolean;
    validate: () => Promise<boolean>;
    save: (opportunityId: string) => Promise<void>;
    reset: () => void;
  };
}

export interface CrmUiConfig {
  helpers: {
    revalidatePaths: (path: string) => Promise<void>;
    FavouriteToggle: ComponentType<{ moduleName: string }>;
    formatCurrency: (cents: number, currency?: string, locale?: string) => string;
    parseCurrencyInput: (input: string) => number;
    centsToInputValue: (cents: number) => string;
  };
  account?: {
    tabs?: CrmTab<AccountInterface>[];
    headerActions?: CrmHeaderAction<AccountInterface>[];
    formSections?: ComponentType<CrmFormSectionProps>[];
    detailFields?: (
      account: AccountInterface,
      t: CrmTranslate,
    ) => Array<{ key: string; label: string; value: ReactNode }>;
    errorTranslator?: (error: unknown, t: CrmTranslate) => unknown;
  };
  person?: { tabs?: CrmTab<PersonInterface>[] };
  opportunity?: {
    tabs?: CrmTab<OpportunityInterface>[];
    editorSection?: CrmOpportunityEditorSection;
    /** Cells inside the Details grid. */
    detailFields?: ComponentType<CrmDetailSectionProps<OpportunityInterface>>;
    /** Blocks before Notes. */
    detailSections?: ComponentType<CrmDetailSectionProps<OpportunityInterface>>[];
  };
}

// Stored on globalThis so the CommonJS and ESM builds of the package share one configuration.
const KEY = Symbol.for("nja-crm.ui");

export function configureCrmUi(config: CrmUiConfig): void {
  (globalThis as unknown as Record<symbol, unknown>)[KEY] = config;
}

export function getCrmUiConfig(): CrmUiConfig {
  const config = (globalThis as unknown as Record<symbol, unknown>)[KEY] as CrmUiConfig | undefined;
  if (!config) throw new Error("nja-crm: configureCrmUi() was not called");
  return config;
}
