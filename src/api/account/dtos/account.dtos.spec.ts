import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate, validateSync } from "class-validator";
import { describe, expect, it } from "vitest";
import type { CrmModuleConfig } from "../../config/crm.config";
import { buildAccountDtos } from "./account.dtos";

const taxRateMeta = { type: "tax-rates", endpoint: "tax-rates", nodeName: "taxRate", labelName: "TaxRate" };
const taxExemptionMeta = {
  type: "tax-exemptions",
  endpoint: "tax-exemptions",
  nodeName: "taxExemption",
  labelName: "TaxExemption",
};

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
        key: "taxExemption",
        model: taxExemptionMeta,
        relationship: "TAX_EXEMPTION",
        direction: "out",
        cardinality: "one",
        dtoKey: "taxexemption",
      },
    ],
  },
};

const ACCOUNT = "8f3c1b8e-6a1d-4b8a-9c2e-1f0a2b3c4d5e";
const RATE = "0b7a4c6e-2d1f-4e3a-8b9c-5d6e7f8a9b0c";
const EXEMPTION = "1c8b5d7f-3e2a-4f4b-9cad-6e7f8a9b0c1d";
const DETAIL = "2d9c6e8a-4f3b-4a5c-8dbe-7f8a9b0c1d2e";

const check = async (Cls: any, body: any) => validate(plainToInstance(Cls, body) as object, { whitelist: true });
const strip = (Cls: any, body: any): any => {
  const instance = plainToInstance(Cls, body) as object;
  validateSync(instance, { whitelist: true });
  return instance;
};

const body = () => ({
  data: {
    type: "accounts",
    id: ACCOUNT,
    attributes: { name: "Acme" },
    relationships: {
      contactdetails: { data: [{ type: "contact-details", id: DETAIL }] },
      taxrate: { data: { type: "tax-rates", id: RATE } },
      taxexemption: { data: { type: "tax-exemptions", id: EXEMPTION } },
    },
  },
});

describe("buildAccountDtos", () => {
  const configured = buildAccountDtos(config);
  const verbs: Array<[string, any]> = [
    ["POST", configured.Post],
    ["PUT", configured.Put],
    ["PATCH", configured.Patch],
  ];

  it("builds a PATCH body", () => {
    expect(configured.Patch).toBeDefined();
  });

  for (const [verb, Cls] of verbs) {
    it(`${verb} accepts taxrate and taxexemption and keeps contactdetails`, async () => {
      expect(await check(Cls, body())).toEqual([]);

      const relationships = strip(Cls, body()).data.relationships;
      expect(relationships.taxrate.data.id).toBe(RATE);
      expect(relationships.taxexemption.data.id).toBe(EXEMPTION);
      expect(relationships.contactdetails.data[0].id).toBe(DETAIL);
    });

    it(`${verb} refuses a taxrate of the wrong type`, async () => {
      const wrong = body();
      wrong.data.relationships.taxrate.data.type = "accounts";
      expect((await check(Cls, wrong)).length).toBeGreaterThan(0);
    });
  }

  it("without configured links, POST, PUT and PATCH strip taxrate and keep contactdetails", () => {
    const plain = buildAccountDtos({});
    for (const Cls of [plain.Post, plain.Put, plain.Patch]) {
      const relationships = strip(Cls, body()).data.relationships;
      expect(relationships).not.toHaveProperty("taxrate");
      expect(relationships).not.toHaveProperty("taxexemption");
      expect(relationships.contactdetails.data[0].id).toBe(DETAIL);
    }
  });
});
