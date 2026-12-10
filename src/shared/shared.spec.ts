import { describe, expect, it } from "vitest";
import {
  ACCOUNT_ENDPOINT,
  AccountRoleOptions,
  AccountStatusOptions,
  CONTACT_DETAIL_ENDPOINT,
  CRM_MODULE_IDS,
  ContactDetailTypeOptions,
  isAccountStatus,
  LOCATION_ENDPOINT,
  OPPORTUNITY_ENDPOINT,
  OpportunitySourceOptions,
  PERSON_ENDPOINT,
  PIPELINE_ENDPOINT,
  PIPELINE_STAGE_ENDPOINT,
} from "./index";

describe("shared constants", () => {
  it("module ids", () => {
    expect(CRM_MODULE_IDS).toEqual({
      Account: "75824d77-bc92-4eb5-990a-9e69bf9e7fee",
      ContactDetail: "45a3e4ec-c297-409b-a550-3b3c32a3361a",
      Location: "da06ac3d-a93b-444b-9009-2cca7b7447be",
      Opportunity: "bc2a7c15-d8dc-4647-b11d-dd2f36ad9ff9",
      Person: "206539fa-ed85-4e51-a3f0-1e9d2517a84e",
      Pipeline: "7cab5f67-a624-4334-92f8-f131672b8a98",
      PipelineStage: "fa38680e-6fb9-4013-9d92-0545d87a9760",
    });
  });

  it("endpoints", () => {
    expect([
      ACCOUNT_ENDPOINT,
      CONTACT_DETAIL_ENDPOINT,
      LOCATION_ENDPOINT,
      OPPORTUNITY_ENDPOINT,
      PERSON_ENDPOINT,
      PIPELINE_ENDPOINT,
      PIPELINE_STAGE_ENDPOINT,
    ]).toEqual([
      "accounts",
      "contact-details",
      "locations",
      "opportunities",
      "persons",
      "pipelines",
      "pipeline-stages",
    ]);
  });

  it("option lists", () => {
    expect(AccountRoleOptions).toEqual(["client", "supplier"]);
    expect(isAccountStatus(AccountStatusOptions[0])).toBe(true);
    expect(isAccountStatus("nope")).toBe(false);
    expect(ContactDetailTypeOptions).toEqual(["email", "phone", "mobile", "fax", "linkedin", "other"]);
    expect(OpportunitySourceOptions).toHaveLength(8);
  });
});
