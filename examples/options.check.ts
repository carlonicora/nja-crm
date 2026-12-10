import type { CrmControllerDecorators, CrmModuleConfig, CrmRelationshipConfig } from "@carlonicora/nja-crm/api";
import type { CrmUiConfig } from "@carlonicora/nja-crm/web";
import type { AccountModule, CrmWebConfig } from "@carlonicora/nja-crm/web/core";

type Exact<T, K extends readonly string[]> = [Exclude<keyof T, K[number]>] extends [never]
  ? [Exclude<K[number], keyof T>] extends [never]
    ? true
    : false
  : false;

export const DOCUMENTED_OPTIONS = {
  apiModule: ["relationships", "guards", "opportunity", "descriptions", "decorators", "imports"],
  apiRelationship: [
    "key",
    "model",
    "relationship",
    "direction",
    "cardinality",
    "required",
    "immutable",
    "readOnly",
    "dtoKey",
    "description",
    "reverse",
    "fields",
  ],
  apiDecorators: ["controller", "routes"],
  webConfig: ["feature", "pageUrls", "currencies", "relationships"],
  webUi: ["helpers", "account", "person", "opportunity"],
  webModule: ["feature", "pageUrl", "name", "icon", "inclusions"],
} as const;

type D = typeof DOCUMENTED_OPTIONS;
export const OPTIONS_MATCH_TYPES: [
  Exact<CrmModuleConfig, D["apiModule"]>,
  Exact<CrmRelationshipConfig, D["apiRelationship"]>,
  Exact<CrmControllerDecorators, D["apiDecorators"]>,
  Exact<CrmWebConfig, D["webConfig"]>,
  Exact<CrmUiConfig, D["webUi"]>,
  Exact<NonNullable<Parameters<typeof AccountModule>[1]>, D["webModule"]>,
] = [true, true, true, true, true, true];
