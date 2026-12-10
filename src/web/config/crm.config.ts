import type { ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";

export type CrmWebEntityKey =
  "account" | "person" | "location" | "contactDetail" | "pipeline" | "pipelineStage" | "opportunity";

/** A link from a CRM entity to an app entity, as the API configuration of the same link declares it. */
export interface CrmWebRelationshipConfig {
  key: string;
  module: () => ModuleWithPermissions;
  cardinality: "one" | "many";
  required?: boolean;
  immutable?: boolean;
  readOnly?: boolean;
  dtoKey?: string;
  /** Edge field names read into the linked record's meta. */
  fields?: string[];
}

export interface CrmWebConfig {
  feature?: string;
  pageUrls?: { account?: string; person?: string; opportunity?: string; pipeline?: string };
  currencies: { options: readonly string[]; labels: Record<string, string> };
  relationships?: Partial<Record<CrmWebEntityKey, CrmWebRelationshipConfig[]>>;
}

// Stored on globalThis so the CommonJS and ESM builds of the package share one configuration.
const KEY = Symbol.for("nja-crm.config");

export function configureCrm(config: CrmWebConfig): void {
  (globalThis as unknown as Record<symbol, unknown>)[KEY] = config;
}

export function getCrmConfig(): CrmWebConfig {
  const config = (globalThis as unknown as Record<symbol, unknown>)[KEY] as CrmWebConfig | undefined;
  if (!config) throw new Error("nja-crm: configureCrm() was not called");
  return config;
}
