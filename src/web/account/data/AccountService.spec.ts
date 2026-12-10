import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const callApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({}));
const callApiWithMetaMock = vi.hoisted(() => vi.fn().mockResolvedValue({ data: null, meta: {} }));

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>()),
  Modules: {
    Account: { name: "accounts", pageUrl: "/accounts", model: null, inclusions: {} },
  },
  AbstractService: class {
    static callApi(...args: any[]) {
      return callApiMock(...args);
    }
    static callApiWithMeta(...args: any[]) {
      return callApiWithMetaMock(...args);
    }
  },
  EndpointCreator: class {
    private params: any;
    private _additionalParams: Record<string, string> = {};
    constructor(params: any) {
      this.params = params;
    }
    addAdditionalParam(key: string, value: string) {
      this._additionalParams[key] = value;
    }
    generate() {
      let url = `${this.params.endpoint.name || this.params.endpoint}`;
      if (this.params.id) url += `/${this.params.id}`;
      if (this.params.childEndpoint) {
        const child =
          typeof this.params.childEndpoint === "string" ? this.params.childEndpoint : this.params.childEndpoint.name;
        url += `/${child}`;
      }
      if (this.params.childId) url += `/${this.params.childId}`;
      const entries = Object.entries(this._additionalParams);
      if (entries.length > 0) {
        url += "?" + entries.map(([k, v]) => `${k}=${v}`).join("&");
      }
      return url;
    }
  },
  HttpMethod: {
    GET: "GET",
    POST: "POST",
    PUT: "PUT",
    DELETE: "DELETE",
    PATCH: "PATCH",
  },
}));

import { configureCrm } from "../../config/crm.config";
import { AccountService } from "./AccountService";

describe("AccountService.delete", () => {
  beforeEach(() => callApiMock.mockClear());

  it("deletes DELETE /accounts/:id with suppressGlobalError, so a 409 reaches AccountDeleter (D4)", async () => {
    await AccountService.delete({ accountId: "a1" });
    expect(callApiMock).toHaveBeenCalledWith(
      expect.objectContaining({ method: "DELETE", endpoint: "accounts/a1", suppressGlobalError: true }),
    );
  });
});

describe("AccountService configured links", () => {
  beforeEach(() => {
    callApiMock.mockClear();
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    configureCrm({
      currencies: { options: [], labels: {} },
      relationships: {
        account: [
          { key: "taxRate", module: () => ({ name: "tax-rates" }) as any, cardinality: "one", dtoKey: "taxrate" },
        ],
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("removeRelated deletes accounts/:id/<linked endpoint>/:relatedId", async () => {
    await AccountService.removeRelated({ id: "a1", key: "taxRate", relatedId: "t1" });
    expect(callApiMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: expect.objectContaining({ name: "accounts" }),
        method: "DELETE",
        endpoint: "accounts/a1/tax-rates/t1",
      }),
    );
  });

  it("addRelated posts to accounts/:id/<linked endpoint>/:relatedId with the linked record as body", async () => {
    await AccountService.addRelated({ id: "a1", key: "taxRate", relatedId: "t1" });
    expect(callApiMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: expect.objectContaining({ name: "accounts" }),
        method: "POST",
        endpoint: "accounts/a1/tax-rates/t1",
        input: { data: { type: "tax-rates", id: "t1" } },
      }),
    );
  });

  it("refuses a key that is not configured", async () => {
    await expect(AccountService.removeRelated({ id: "a1", key: "nope", relatedId: "t1" })).rejects.toThrow(
      'nja-crm: account has no configured relationship "nope"',
    );
  });
});
