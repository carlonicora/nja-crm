import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return { ...actual, Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }) };
});

import { configureCrm } from "../../config/crm.config";
import { Person } from "./Person";

describe("Person relationship keys", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    configureCrm({ currencies: { options: [], labels: {} } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("writes contact details and locations under the descriptor keys contactdetails and locations", () => {
    const body = new Person().createJsonApi({
      id: "p1",
      first_name: "Ada",
      last_name: "Lovelace",
      accountId: "a1",
      contactDetailIds: ["c1"],
      locationIds: ["l1"],
    });

    expect(body.data.relationships.contactdetails).toEqual({ data: [{ type: "ContactDetail", id: "c1" }] });
    expect(body.data.relationships.locations).toEqual({ data: [{ type: "Location", id: "l1" }] });
    expect(body.data.relationships).not.toHaveProperty("contactDetail");
    expect(body.data.relationships).not.toHaveProperty("location");
  });
});
