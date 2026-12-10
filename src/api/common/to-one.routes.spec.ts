import "reflect-metadata";
import { RequestMethod } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { CrmRelationshipConfig } from "../config/crm.config";
import { addToOneRoutes } from "./to-one.routes";

const accountMeta = { type: "accounts", endpoint: "accounts", nodeName: "account", labelName: "Account" };
const taxRateMeta = { type: "tax-rates", endpoint: "tax-rates", nodeName: "taxRate", labelName: "TaxRate" };

const entries: CrmRelationshipConfig[] = [
  {
    key: "taxRate",
    model: taxRateMeta,
    relationship: "DEFAULT_TAX",
    direction: "out",
    cardinality: "one",
    dtoKey: "taxrate",
  },
  { key: "pricing", model: taxRateMeta, relationship: "SUPPLIES", direction: "out", cardinality: "many" },
  { key: "ro", model: taxRateMeta, relationship: "RO", direction: "out", cardinality: "one", readOnly: true },
];

function build() {
  class StubController {
    service = { addToRelationshipFromDTO: vi.fn(), removeToOneRelationship: vi.fn() };
  }
  const added = addToOneRoutes(StubController, {
    meta: accountMeta,
    idParam: "accountId",
    dtoName: "Account",
    entries,
    serviceProperty: "service",
  });
  const proto = StubController.prototype as unknown as Record<string, (...args: unknown[]) => Promise<unknown>>;
  return { StubController, added, proto };
}

describe("addToOneRoutes", () => {
  it("adds an add and a remove route per writable to-one link", () => {
    const { added } = build();
    expect(added.map((route) => route.name)).toEqual(["add_taxRate", "remove_taxRate"]);
    expect(added.map((route) => route.kind)).toEqual(["update", "update"]);
  });

  it("adds nothing without configuration", () => {
    class Empty {}
    expect(
      addToOneRoutes(Empty, {
        meta: accountMeta,
        idParam: "accountId",
        dtoName: "Account",
        entries: undefined,
        serviceProperty: "s",
      }),
    ).toEqual([]);
  });

  it("declares the add route with today's path and body type", () => {
    const { proto } = build();
    expect(Reflect.getMetadata("path", proto.add_taxRate)).toBe("accounts/:accountId/tax-rates/:taxRateId");
    expect(Reflect.getMetadata("method", proto.add_taxRate)).toBe(RequestMethod.POST);
    const types = Reflect.getMetadata("design:paramtypes", proto, "add_taxRate") as Array<{ name: string }>;
    expect(types[3].name).toBe("AccountTaxRateAddSingleDTO");
  });

  it("declares the remove route as a 204 DELETE", () => {
    const { proto } = build();
    expect(Reflect.getMetadata("path", proto.remove_taxRate)).toBe("accounts/:accountId/tax-rates/:taxRateId");
    expect(Reflect.getMetadata("method", proto.remove_taxRate)).toBe(RequestMethod.DELETE);
    expect(Reflect.getMetadata("__httpCode__", proto.remove_taxRate)).toBe(204);
  });

  it("removes only the edge to the record named in the URL, then replies", async () => {
    const { StubController } = build();
    const controller = new StubController() as any;
    const reply = { send: vi.fn() };
    await controller.remove_taxRate(reply, "a1", "t1", { params: { accountId: "a1" } });
    expect(controller.service.removeToOneRelationship).toHaveBeenCalledWith({
      id: "a1",
      key: "taxRate",
      linkedId: "t1",
    });
    expect(reply.send).toHaveBeenCalledWith();
    expect(controller.service.removeToOneRelationship.mock.invocationCallOrder[0]).toBeLessThan(
      reply.send.mock.invocationCallOrder[0],
    );
  });

  it("adds through the service and sends its response", async () => {
    const { StubController } = build();
    const controller = new StubController() as any;
    controller.service.addToRelationshipFromDTO.mockResolvedValue({ data: "doc" });
    const reply = { send: vi.fn() };
    await controller.add_taxRate(reply, "a1", "t1", {}, { params: { accountId: "a1" } });
    expect(controller.service.addToRelationshipFromDTO).toHaveBeenCalledWith({
      id: "a1",
      relationship: "taxRate",
      data: { id: "t1", type: "tax-rates" },
    });
    expect(reply.send).toHaveBeenCalledWith({ data: "doc" });
  });
});
