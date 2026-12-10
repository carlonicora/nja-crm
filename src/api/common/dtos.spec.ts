import "reflect-metadata";
import { plainToInstance, Type as TransformType } from "class-transformer";
import { Equals, IsNotEmpty, IsOptional, IsString, IsUUID, validate, ValidateNested } from "class-validator";
import { describe, expect, it } from "vitest";
import type { CrmRelationshipConfig } from "../config/crm.config";
import { buildAddSingleDto, buildWriteDtos } from "./dtos";

const xMeta = { type: "xs", endpoint: "xs", nodeName: "x", labelName: "X" };
const taxRateMeta = { type: "tax-rates", endpoint: "tax-rates", nodeName: "taxRate", labelName: "TaxRate" };
const tagMeta = { type: "tags", endpoint: "tags", nodeName: "tag", labelName: "Tag" };

class ContactDetailRefDTO {
  @Equals("contact-details")
  type: string;

  @IsUUID()
  id: string;
}

class ContactDetailListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @TransformType(() => ContactDetailRefDTO)
  data: ContactDetailRefDTO[];
}

class XAttributesDTO {
  @IsOptional()
  @IsString()
  name?: string;
}

class XRelationshipsDTO {
  @ValidateNested({ each: true })
  @IsOptional()
  @TransformType(() => ContactDetailListDTO)
  contactdetails?: ContactDetailListDTO;
}

const entries: CrmRelationshipConfig[] = [
  {
    key: "taxRate",
    model: taxRateMeta,
    relationship: "DEFAULT_TAX",
    direction: "out",
    cardinality: "one",
    dtoKey: "taxrate",
  },
  { key: "tags", model: tagMeta, relationship: "TAGGED", direction: "out", cardinality: "many", required: true },
  {
    key: "pricing",
    model: taxRateMeta,
    relationship: "SUPPLIES",
    direction: "out",
    cardinality: "many",
    readOnly: true,
  },
];

const dtos = buildWriteDtos(
  {
    meta: xMeta,
    name: "X",
    post: { attributes: XAttributesDTO, relationships: XRelationshipsDTO },
    put: { attributes: XAttributesDTO, relationships: XRelationshipsDTO },
    patch: { attributes: XAttributesDTO, relationships: XRelationshipsDTO },
  },
  entries,
);

const ID = "1b4e28ba-2fa1-11d2-883f-0016d3cca427";
const TAX_ID = "6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b";
const TAG_ID = "3d6f4e1c-9b8a-4c7d-8e2f-1a2b3c4d5e6f";

const body = (relationships: Record<string, unknown>) => ({
  data: { type: "xs", id: ID, attributes: { name: "n" }, relationships },
});

const errorsOf = async (cls: unknown, plain: unknown, whitelist = false) =>
  validate(plainToInstance(cls as any, plain) as object, { whitelist });

describe("buildWriteDtos", () => {
  it("names the classes after the entity", () => {
    expect(dtos.Post.name).toBe("XPostDTO");
    expect(dtos.Put.name).toBe("XPutDTO");
    expect(dtos.Patch!.name).toBe("XPatchDTO");
  });

  it("accepts a configured to-one link under its dtoKey", async () => {
    const errors = await errorsOf(
      dtos.Post,
      body({
        taxrate: { data: { type: "tax-rates", id: TAX_ID } },
        tags: { data: [{ type: "tags", id: TAG_ID }] },
        contactdetails: { data: [{ type: "contact-details", id: TAG_ID }] },
      }),
    );
    expect(errors).toEqual([]);
  });

  it("refuses a link of the wrong type", async () => {
    const errors = await errorsOf(
      dtos.Post,
      body({ taxrate: { data: { type: "other", id: TAX_ID } }, tags: { data: [{ type: "tags", id: TAG_ID }] } }),
    );
    expect(errors).not.toEqual([]);
  });

  it("keeps the static relationships' validation", async () => {
    const errors = await errorsOf(
      dtos.Post,
      body({ tags: { data: [{ type: "tags", id: TAG_ID }] }, contactdetails: { data: [{ type: "other", id: ID }] } }),
    );
    expect(errors).not.toEqual([]);
  });

  it("refuses a POST without a required link", async () => {
    expect(await errorsOf(dtos.Post, body({}))).not.toEqual([]);
  });

  it("refuses a PUT without a required link", async () => {
    expect(await errorsOf(dtos.Put, body({}))).not.toEqual([]);
  });

  it("accepts a PATCH without a required link", async () => {
    expect(await errorsOf(dtos.Patch, body({}))).toEqual([]);
  });

  it("accepts a PATCH without attributes and relationships", async () => {
    expect(await errorsOf(dtos.Patch, { data: { type: "xs", id: ID } })).toEqual([]);
  });

  it("strips a readOnly link under whitelist", async () => {
    const instance = plainToInstance(
      dtos.Post as any,
      body({ tags: { data: [{ type: "tags", id: TAG_ID }] }, pricing: { data: [{ type: "tax-rates", id: TAX_ID }] } }),
    ) as any;
    expect(await validate(instance, { whitelist: true })).toEqual([]);
    expect(instance.data.relationships.pricing).toBeUndefined();
    expect(instance.data.relationships.tags).toBeDefined();
  });

  it("leaves the static relationships class untouched", async () => {
    const errors = await validate(plainToInstance(XRelationshipsDTO, {}) as object);
    expect(errors).toEqual([]);
  });

  it("builds no PATCH without patch parts", () => {
    const only = buildWriteDtos(
      {
        meta: xMeta,
        name: "Y",
        post: { attributes: XAttributesDTO, relationships: XRelationshipsDTO },
        put: { attributes: XAttributesDTO, relationships: XRelationshipsDTO },
      },
      undefined,
    );
    expect(only.Patch).toBeUndefined();
  });
});

describe("buildWriteDtos: edge fields on a writable link", () => {
  const edgeDtos = buildWriteDtos(
    {
      meta: xMeta,
      name: "Y",
      post: { attributes: XAttributesDTO, relationships: XRelationshipsDTO },
      put: { attributes: XAttributesDTO, relationships: XRelationshipsDTO },
    },
    [
      {
        key: "tags",
        model: tagMeta,
        relationship: "TAGGED",
        direction: "out",
        cardinality: "many",
        fields: [
          { name: "weight", type: "number", required: true },
          { name: "note", type: "string" },
        ],
      },
    ],
  );

  it("keeps the edge values under whitelist", async () => {
    const instance = plainToInstance(
      edgeDtos.Post as any,
      body({ tags: { data: [{ type: "tags", id: TAG_ID, meta: { weight: 2, note: "n", extra: 1 } }] } }),
    ) as any;
    expect(await validate(instance, { whitelist: true })).toEqual([]);
    expect(instance.data.relationships.tags.data[0].meta).toEqual({ weight: 2, note: "n" });
  });

  it("refuses a missing required edge field and a value of the wrong type", async () => {
    expect(
      await errorsOf(edgeDtos.Post, body({ tags: { data: [{ type: "tags", id: TAG_ID, meta: { note: "n" } }] } })),
    ).not.toEqual([]);
    expect(
      await errorsOf(edgeDtos.Post, body({ tags: { data: [{ type: "tags", id: TAG_ID, meta: { weight: "two" } }] } })),
    ).not.toEqual([]);
  });
});

describe("buildAddSingleDto", () => {
  const Dto = buildAddSingleDto("tax-rates", "AccountTaxRateAddSingle");

  it("is named after the route", () => {
    expect(Dto.name).toBe("AccountTaxRateAddSingleDTO");
  });

  it("accepts no body and a body naming the linked record", async () => {
    expect(await errorsOf(Dto, {})).toEqual([]);
    expect(await errorsOf(Dto, { data: { type: "tax-rates", id: TAX_ID } })).toEqual([]);
  });

  it("refuses a body of the wrong type", async () => {
    expect(await errorsOf(Dto, { data: { type: "other", id: TAX_ID } })).not.toEqual([]);
  });
});
