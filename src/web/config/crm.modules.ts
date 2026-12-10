import type { ModuleFactory, ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";

type CrmInclusions = NonNullable<Parameters<ModuleFactory>[0]["inclusions"]>;

/** Options every CRM module factory takes. Without `feature` the module has no feature; without
 *  `pageUrl` the package renders no link to that module's page. */
export interface CrmModuleOptions {
  feature?: string;
  pageUrl?: string;
  /** Replaces the module's `name`. */
  name?: string;
  icon?: ModuleWithPermissions["icon"];
  /** Merged over the module's own inclusions: the lists of each entry are appended. */
  inclusions?: Record<string, unknown>;
}

/** The module's own inclusions with `extra` merged on top: per inclusion key, `fields`, `types`
 *  and `include` are concatenated, every other property is replaced. */
export function mergeCrmInclusions(own: CrmInclusions, extra: Record<string, unknown> | undefined): CrmInclusions {
  if (!extra) return own;
  const merged: CrmInclusions = { ...own };
  for (const [key, value] of Object.entries(extra as CrmInclusions)) {
    const base = merged[key];
    if (!base) {
      merged[key] = value;
      continue;
    }
    merged[key] = {
      ...base,
      ...value,
      ...(base.fields || value.fields ? { fields: [...(base.fields ?? []), ...(value.fields ?? [])] } : {}),
      ...(base.types || value.types ? { types: [...(base.types ?? []), ...(value.types ?? [])] } : {}),
      ...(base.include || value.include ? { include: [...(base.include ?? []), ...(value.include ?? [])] } : {}),
    };
  }
  return merged;
}
