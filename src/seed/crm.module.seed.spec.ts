import { describe, expect, it } from "vitest";
import { CRM_MODULE_IDS, CRM_MODULE_SEED_QUERY, crmModuleSeedQueries } from "./index";

describe("crmModuleSeedQueries", () => {
  const queries = crmModuleSeedQueries({ featureId: "f" });

  it("returns one module query per CRM module, in the given feature", () => {
    expect(queries).toHaveLength(7);
    expect(queries.every((entry) => entry.queryParams.featureId === "f")).toBe(true);
    expect(new Set(queries.map((entry) => entry.queryParams.moduleId))).toEqual(new Set(Object.values(CRM_MODULE_IDS)));
    expect(queries.find((entry) => entry.queryParams.moduleId === CRM_MODULE_IDS.Account)?.queryParams.moduleName).toBe(
      "Account",
    );
    expect(queries.every((entry) => entry.query === CRM_MODULE_SEED_QUERY)).toBe(true);
  });

  it("gives every module full CRUD permissions", () => {
    const fullCrud = JSON.stringify([
      { type: "create", value: true },
      { type: "read", value: true },
      { type: "update", value: true },
      { type: "delete", value: true },
    ]);
    expect(queries.every((entry) => entry.queryParams.permissions === fullCrud)).toBe(true);
  });

  it("merges the module and its feature edge, and touches no role", () => {
    expect(CRM_MODULE_SEED_QUERY).toContain("MERGE (module:Module {id: $moduleId})");
    expect(CRM_MODULE_SEED_QUERY).toContain("MERGE (module)-[:IN_FEATURE]->(feature)");
    expect(CRM_MODULE_SEED_QUERY).not.toContain("Role");
  });
});
