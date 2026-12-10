import { CRM_MODULE_IDS } from "../shared/crm.module.ids";

/** One seed query; structurally a library `MigrationInterface`, so an app spreads it into its `migration` array. */
export type CrmSeedQuery = { query: string; queryParams: Record<string, unknown> };

/** The module seed query an app runs in its migrations: creates each CRM module, keeps its name and permissions current, and links it to its feature. */
export const CRM_MODULE_SEED_QUERY = `
    MERGE (module:Module {id: $moduleId})
    ON CREATE SET 
        module.name=$moduleName, 
        module.permissions = $permissions,
        module.createdAt = datetime(), 
        module.updatedAt = datetime()
    ON MATCH SET 
        module.name = $moduleName,
        module.updatedAt = CASE WHEN module.permissions <> $permissions THEN datetime() ELSE module.updatedAt END,
        module.permissions = CASE WHEN module.permissions <> $permissions THEN $permissions ELSE module.permissions END
    WITH module

    MATCH (feature:Feature) WHERE $featureId IS NOT NULL AND feature.id = $featureId
    WITH module, feature
    WHERE feature IS NOT NULL
    MERGE (module)-[:IN_FEATURE]->(feature)
`;

/** Full CRUD starting permissions (the literal values of the library's `Action`); the app's permission file sets the grants. */
const FULL_CRUD = JSON.stringify([
  { type: "create", value: true },
  { type: "read", value: true },
  { type: "update", value: true },
  { type: "delete", value: true },
]);

/** The seven CRM module nodes, all in the given feature. */
export function crmModuleSeedQueries(params: { featureId: string }): CrmSeedQuery[] {
  return (Object.keys(CRM_MODULE_IDS) as Array<keyof typeof CRM_MODULE_IDS>).map((moduleName) => ({
    query: CRM_MODULE_SEED_QUERY,
    queryParams: {
      moduleName,
      moduleId: CRM_MODULE_IDS[moduleName],
      featureId: params.featureId,
      permissions: FULL_CRUD,
    },
  }));
}
