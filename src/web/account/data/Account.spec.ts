import { AbstractApiData, DataClassRegistry } from "@carlonicora/nextjs-jsonapi/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return { ...actual, Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }) };
});

import { configureCrm } from "../../config/crm.config";
import { Account } from "./Account";

class FakeEntity extends AbstractApiData {
  private _name?: string;
  get name() {
    return this._name ?? "";
  }
  rehydrate(d: any) {
    super.rehydrate(d);
    this._name = d.jsonApi.attributes?.name;
    return this;
  }
  createJsonApi() {
    return {};
  }
}

const TaxRateStub = { name: "tax-rates", model: FakeEntity };
const ItemStub = { name: "items", model: FakeEntity };

describe("Account without fiscal_data", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    configureCrm({ currencies: { options: [], labels: {} } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("neither reads nor exposes fiscal_data", () => {
    const account = new Account().rehydrate({
      jsonApi: {
        id: "a1",
        type: "accounts",
        attributes: { name: "ACME", fiscal_data: "{}" },
        relationships: {},
        meta: {},
      },
      included: [],
    } as any);
    expect("fiscal_data" in account).toBe(false);
    expect((account as any).fiscal_data).toBeUndefined();
  });

  it("never serialises fiscal_data", () => {
    const body = new Account().createJsonApi({ id: "a1", name: "ACME", fiscal_data: "{}" } as any);
    expect("fiscal_data" in body.data.attributes).toBe(false);
  });
});

describe("Account configured links", () => {
  let account: Account;

  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    DataClassRegistry.registerObjectClass(TaxRateStub as any, FakeEntity);
    DataClassRegistry.registerObjectClass(ItemStub as any, FakeEntity);
    configureCrm({
      currencies: { options: [], labels: {} },
      relationships: {
        account: [
          { key: "taxRate", module: () => TaxRateStub as any, cardinality: "one", dtoKey: "taxrate" },
          {
            key: "pricing",
            module: () => ItemStub as any,
            cardinality: "many",
            dtoKey: "supplierpricings",
            readOnly: true,
            fields: ["price"],
          },
        ],
      },
    });
    // the fixture document carries the links under their wire names: relationships.taxrate and relationships.supplierpricings
    account = new Account().rehydrate({
      jsonApi: {
        id: "a1",
        type: "accounts",
        attributes: { name: "ACME" },
        relationships: {
          taxrate: { data: { type: "tax-rates", id: "t1" } },
          supplierpricings: { data: [{ type: "items", id: "i1", meta: { price: 12 } }] },
        },
        meta: {},
      },
      included: [
        { type: "tax-rates", id: "t1", attributes: { name: "VAT 22" } },
        { type: "items", id: "i1", attributes: { name: "Bolt" } },
      ],
    } as any);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    DataClassRegistry.clear();
  });

  it("reads a configured to-one link from its wire name", () => {
    expect(account.related("taxRate")?.id).toBe("t1");
  });

  it("reads a configured many link with its edge values", () => {
    expect((account.relatedMany("pricing")[0] as any).price).toBe(12);
  });

  it("writes a configured link under its dtoKey", () => {
    expect(
      new Account().createJsonApi({ id: "a1", name: "ACME", related: { taxRate: "t1" } }).data.relationships.taxrate,
    ).toEqual({
      data: { type: "tax-rates", id: "t1" },
    });
  });

  it("never writes a readOnly link", () => {
    const relationships = new Account().createJsonApi({ id: "a1", name: "ACME", related: { pricing: ["i1"] } }).data
      .relationships;
    expect(relationships.pricing).toBeUndefined();
    expect(relationships.supplierpricings).toBeUndefined();
  });

  it("writes nothing for a null link", () => {
    expect(
      new Account().createJsonApi({ id: "a1", name: "ACME", related: { taxRate: null } }).data.relationships.taxrate,
    ).toBeUndefined();
  });
});
