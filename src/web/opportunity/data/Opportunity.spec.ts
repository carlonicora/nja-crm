import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return { ...actual, Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }) };
});

import { configureCrm } from "../../config/crm.config";
import { Opportunity } from "./Opportunity";

describe("Opportunity without the estimate", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    configureCrm({ currencies: { options: ["EUR"], labels: { EUR: "Euro" } } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("value is undefined when the API sends none or null, not 0", () => {
    const hydrate = (attributes: Record<string, unknown>) =>
      new Opportunity().rehydrate({
        jsonApi: { id: "o1", type: "opportunities", attributes, relationships: {}, meta: {} },
        included: [],
      } as any);

    expect(hydrate({ name: "OPP-1" }).value).toBeUndefined();
    expect(hydrate({ name: "OPP-1", value: null }).value).toBeUndefined();
    expect(hydrate({ name: "OPP-1", value: 0 }).value).toBe(0);
  });

  it("a rehydrated opportunity has no loan, rental or estimate property", () => {
    const opportunity = new Opportunity().rehydrate({
      jsonApi: {
        id: "o1",
        type: "opportunities",
        attributes: {
          name: "OPP-1",
          is_loan: true,
          rental_start_date: "2026-01-01",
          rental_end_date: "2026-01-31",
        },
        relationships: {
          estimateitems: { data: [{ type: "items", id: "i1", meta: { quantity: 2 } }] },
          labourlines: { data: [{ type: "labour-categories", id: "l1", meta: { peopleCount: 1, hoursPerPerson: 2 } }] },
        },
        meta: {},
      },
      included: [],
    } as any);

    for (const property of [
      "is_loan",
      "rental_start_date",
      "rental_end_date",
      "estimateItems",
      "estimateConsumables",
      "estimateTemplates",
      "estimateTools",
      "labourLines",
    ]) {
      expect(property in opportunity).toBe(false);
    }
  });

  it("never writes the loan attribute or the estimate relationships", () => {
    const body = new Opportunity().createJsonApi({
      id: "o1",
      name: "OPP-1",
      accountId: "a1",
      pipelineStageId: "s1",
      is_loan: true,
      rental_start_date: new Date(2026, 0, 1),
      estimateItemIds: ["i1"],
      labourLineIds: ["l1"],
    } as any);

    expect("is_loan" in body.data.attributes).toBe(false);
    expect("rental_start_date" in body.data.attributes).toBe(false);
    expect("rental_end_date" in body.data.attributes).toBe(false);
    for (const relationship of [
      "estimateitems",
      "estimateconsumables",
      "estimatetemplates",
      "estimatetools",
      "labourlines",
    ]) {
      expect(relationship in body.data.relationships).toBe(false);
    }
  });

  it("writes a null value as null, so the API clears it; an absent value is left out", () => {
    const cleared = new Opportunity().createJsonApi({
      id: "o1",
      name: "OPP-1",
      value: null,
      accountId: "a1",
      pipelineStageId: "s1",
    });
    expect(cleared.data.attributes).toHaveProperty("value", null);
    const absent = new Opportunity().createJsonApi({ id: "o1", name: "OPP-1", accountId: "a1", pipelineStageId: "s1" });
    expect("value" in absent.data.attributes).toBe(false);
  });

  it("writes value, expected_close_date, persons and pipelinestage as today", () => {
    const body = new Opportunity().createJsonApi({
      id: "o1",
      name: "OPP-1",
      value: 12345,
      expected_close_date: new Date(2026, 11, 31, 23, 30),
      accountId: "a1",
      personIds: ["p1", "p2"],
      personMeta: [
        { id: "p1", is_primary: true },
        { id: "p2", is_primary: false },
      ],
      pipelineStageId: "s1",
      position: 3,
    });

    expect(body.data.attributes.value).toBe(12345);
    expect(body.data.attributes.expected_close_date).toBe("2026-12-31");
    expect(body.data.relationships.account).toEqual({ data: { type: "Account", id: "a1" } });
    expect(body.data.relationships.persons).toEqual({
      data: [
        { type: "Person", id: "p1", meta: { is_primary: true } },
        { type: "Person", id: "p2", meta: { is_primary: false } },
      ],
    });
    expect(body.data.relationships.pipelinestage).toEqual({
      data: { type: "PipelineStage", id: "s1", meta: { position: 3 } },
    });
  });
});
