import { entityDescriptorRegistry, entityTenancyRegistry } from "@carlonicora/nestjs-neo4jsonapi";
import { beforeEach, describe, expect, it } from "vitest";
import type { CrmModuleConfig } from "./crm.config";
import { buildCrmDescriptors } from "./crm.descriptors";
import {
  ACCOUNT_ENDPOINT,
  CONTACT_DETAIL_ENDPOINT,
  LOCATION_ENDPOINT,
  OPPORTUNITY_ENDPOINT,
  PERSON_ENDPOINT,
  PIPELINE_ENDPOINT,
  PIPELINE_STAGE_ENDPOINT,
} from "../../shared/crm.endpoints";

const TYPES = ["accounts", "persons", "locations", "contact-details", "pipelines", "pipeline-stages", "opportunities"];
const LABELS = [
  "Account",
  "Person",
  "Location",
  "ContactDetail",
  "Pipeline",
  "PipelineStage",
  "Opportunity",
  "TaxRate",
];

const taxRateMeta = { type: "tax-rates", endpoint: "tax-rates", nodeName: "taxRate", labelName: "TaxRate" };
const config: CrmModuleConfig = {
  relationships: {
    account: [
      {
        key: "taxRate",
        model: taxRateMeta,
        relationship: "DEFAULT_TAX",
        direction: "out",
        cardinality: "one",
        dtoKey: "taxrate",
      },
      {
        key: "pricing",
        model: taxRateMeta,
        relationship: "SUPPLIES",
        direction: "out",
        cardinality: "many",
        readOnly: true,
        fields: [{ name: "price", type: "number", required: true }],
      },
    ],
  },
};

describe("buildCrmDescriptors", () => {
  beforeEach(() => {
    for (const type of TYPES) entityDescriptorRegistry.unregister(type);
    for (const label of LABELS) entityTenancyRegistry.unregister(label);
  });

  it("returns the same descriptors for the same config object", () => {
    expect(buildCrmDescriptors(config)).toBe(buildCrmDescriptors(config));
  });

  it("adds configured links after the entity's own", () => {
    const { account } = buildCrmDescriptors(config);
    expect(Object.keys(account.relationships)).toEqual(["contactDetail", "location", "taxRate", "pricing"]);
    expect(account.relationships.taxRate).toMatchObject({
      relationship: "DEFAULT_TAX",
      cardinality: "one",
      required: false,
      dtoKey: "taxrate",
    });
    expect(account.relationships.pricing).toMatchObject({
      readOnly: true,
      fields: [{ name: "price", type: "number", required: true }],
    });
  });

  it.each([
    [{ relationships: { nope: [] } }, 'unknown entity "nope"'],
    [
      { relationships: { account: [{ ...config.relationships!.account![0], key: "location" }] } },
      'relationship key "location" is reserved',
    ],
    [
      { relationships: { account: [{ ...config.relationships!.account![0], key: "company" }] } },
      'relationship key "company" is reserved',
    ],
    [
      { relationships: { account: [config.relationships!.account![0], config.relationships!.account![0]] } },
      'relationship key "taxRate" is duplicated',
    ],
    [
      { relationships: { account: [{ ...config.relationships!.account![0], readOnly: true, immutable: true }] } },
      "cannot be both readOnly and immutable",
    ],
    [
      { opportunity: { effectiveValue: () => ({ cypher: "WITH 1 AS effective_value", params: { statuses: [] } }) } },
      'parameter "statuses" must start with "crm_"',
    ],
    [
      { opportunity: { deleteWith: () => ({ cypher: "WITH opportunity", params: { x: 1 } }) } },
      'parameter "x" must start with "crm_"',
    ],
  ])("refuses %#", (bad, message) => {
    expect(() => buildCrmDescriptors(bad as CrmModuleConfig)).toThrow(`nja-crm: `);
    expect(() => buildCrmDescriptors(bad as CrmModuleConfig)).toThrow(message as string);
  });

  it("accepts fragment parameters that start with crm_", () => {
    expect(() =>
      buildCrmDescriptors({
        opportunity: { effectiveValue: () => ({ cypher: "WITH 1 AS effective_value", params: { crm_x: 1 } }) },
      }),
    ).not.toThrow();
  });

  it("uses the app's descriptions", () => {
    const d = buildCrmDescriptors({ descriptions: { account: { entity: "X", fields: { name: "Y" } } } });
    expect(d.account.description).toBe("X");
  });

  it("lets the app's descriptions override a configured link's own text", () => {
    const [taxRate] = config.relationships!.account!;
    const d = buildCrmDescriptors({
      relationships: { account: [{ ...taxRate, description: "entry text" }] },
      descriptions: { account: { relationships: { taxRate: "override text" } } },
    });
    expect(d.account.relationships.taxRate.description).toBe("override text");
  });

  it("builds every endpoint from the shared constants", () => {
    const d = buildCrmDescriptors({});
    expect([
      d.account.model.endpoint,
      d.contactDetail.model.endpoint,
      d.location.model.endpoint,
      d.opportunity.model.endpoint,
      d.person.model.endpoint,
      d.pipeline.model.endpoint,
      d.pipelineStage.model.endpoint,
    ]).toEqual([
      ACCOUNT_ENDPOINT,
      CONTACT_DETAIL_ENDPOINT,
      LOCATION_ENDPOINT,
      OPPORTUNITY_ENDPOINT,
      PERSON_ENDPOINT,
      PIPELINE_ENDPOINT,
      PIPELINE_STAGE_ENDPOINT,
    ]);
  });

  describe("Opportunity effective_value", () => {
    const record = (columns: Record<string, unknown>) => ({
      has: (key: string) => key in columns,
      get: (key: string) => columns[key],
    });
    const map = (columns: Record<string, unknown>) =>
      buildCrmDescriptors({}).opportunity.model.mapper({
        data: { id: "o1", name: "n" },
        record: record(columns),
        entityFactory: {},
      });

    it("is declared once, as a virtual field (serialised as an attribute, never stored)", () => {
      const { opportunity } = buildCrmDescriptors({});
      expect(Object.keys(opportunity.fields)).not.toContain("effective_value");
      expect(Object.keys(opportunity.computed)).not.toContain("effective_value");
      expect(Object.keys(opportunity.virtualFields)).toEqual(["effective_value"]);
      expect(opportunity.virtualFields.effective_value.meta).toBeUndefined();
      expect(opportunity.virtualFields.effective_value.excludeFromJsonApi).toBeUndefined();
    });

    it("reads the projected column: absent, null or a number", () => {
      expect(map({}).effective_value).toBeUndefined();
      expect(map({ effective_value: null }).effective_value).toBeNull();
      expect(map({ effective_value: { toNumber: () => 42 } }).effective_value).toBe(42);
      expect(map({ effective_value: 7 }).effective_value).toBe(7);
    });

    it("takes the app's description", () => {
      const d = buildCrmDescriptors({ descriptions: { opportunity: { fields: { effective_value: "Quote total." } } } });
      expect(d.opportunity.virtualFields.effective_value.description).toBe("Quote total.");
    });
  });

  describe("reverse and chat overrides", () => {
    it("keeps the package's reverse text on Person.account without an override", () => {
      expect(buildCrmDescriptors({}).person.relationships.account.reverse).toEqual({
        name: "persons",
        description: "Individuals (contacts) associated with this account.",
      });
    });

    it("uses descriptions.person.reverses.account for the reverse of Person.account", () => {
      const d = buildCrmDescriptors({ descriptions: { person: { reverses: { account: "The client's contacts." } } } });
      expect(d.person.relationships.account.reverse).toEqual({
        name: "persons",
        description: "The client's contacts.",
      });
    });

    it("keeps the package's chat block without an override", () => {
      const { person } = buildCrmDescriptors({});
      expect(person.chat!.summary!({ first_name: "Ada", last_name: "Lovelace" })).toBe("Ada Lovelace");
      expect(person.chat!.textSearchFields).toEqual(["first_name", "last_name"]);
    });

    it.each(["account", "person", "location", "contactDetail", "pipeline", "pipelineStage", "opportunity"] as const)(
      "replaces the %s chat summary with descriptions.<entity>.chat.summary, keeping the rest",
      (entity) => {
        const neutral = buildCrmDescriptors({})[entity].chat!;
        const d = buildCrmDescriptors({ descriptions: { [entity]: { chat: { summary: () => "app summary" } } } });
        expect(d[entity].chat!.summary!({ id: "x" })).toBe("app summary");
        expect(d[entity].chat!.textSearchFields).toEqual(neutral.textSearchFields);
      },
    );
  });
});
