import { Modules, type ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";

/** The seven registry entries the CRM screens read. The type and the registration check both derive from it. */
export const CRM_MODULE_NAMES = [
  "Account",
  "ContactDetail",
  "Location",
  "Opportunity",
  "Person",
  "Pipeline",
  "PipelineStage",
] as const;

export type CrmModuleName = (typeof CRM_MODULE_NAMES)[number];

const NAMES: ReadonlySet<PropertyKey> = new Set<PropertyKey>(CRM_MODULE_NAMES);

/**
 * The seven CRM registry entries, typed without the app's `AppModuleDefinitions`
 * augmentation. Each read goes to `Modules`; a name the app did not register fails on
 * first access with an error naming this package.
 */
export const CrmModules = new Proxy({} as { readonly [K in CrmModuleName]: ModuleWithPermissions }, {
  get(_target, prop) {
    if (!NAMES.has(prop)) return Reflect.get(Modules, prop);

    let module: unknown;
    try {
      module = Reflect.get(Modules, prop);
    } catch (cause) {
      throw new Error(`nja-crm: module "${String(prop)}" is not registered`, { cause });
    }
    if (!module) throw new Error(`nja-crm: module "${String(prop)}" is not registered`);
    return module;
  },
});
