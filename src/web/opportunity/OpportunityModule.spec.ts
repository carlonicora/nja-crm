import type { ModuleFactory, ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";
import { describe, expect, it } from "vitest";
import { OpportunityModule } from "./OpportunityModule";

describe("OpportunityModule", () => {
  it("reads every flag of the included pipeline stage, is_quoted included", () => {
    let params: Parameters<ModuleFactory>[0] | undefined;
    const factory: ModuleFactory = (received) => {
      params = received;
      return {} as ModuleWithPermissions;
    };

    OpportunityModule(factory);

    const stage = params?.inclusions?.lists?.fields?.find((inclusion) => inclusion.type === "pipeline-stages");
    expect(stage?.fields).toEqual(["name", "color", "percentage", "is_won", "is_lost", "is_quoted"]);
  });
});
