import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return { ...actual, Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }) };
});

import { configureCrm } from "../../config/crm.config";
import { Account } from "./Account";

describe("Account relationship keys", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    configureCrm({ currencies: { options: [], labels: {} } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("writes contact details under the descriptor key contactdetails", () => {
    const body = new Account().createJsonApi({ id: "a1", name: "ACME", contactDetailIds: ["c1"] });

    expect(body.data.relationships.contactdetails).toEqual({ data: [{ type: "ContactDetail", id: "c1" }] });
    expect(body.data.relationships).not.toHaveProperty("contactDetail");
  });
});
