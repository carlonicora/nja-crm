import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const perms = vi.hoisted(() => ({ allowed: new Set<string>() })); // entries "<ModuleName>:<action>"
const mocks = vi.hoisted(() => ({ props: undefined as any, remove: vi.fn() }));

vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  CommonDeleter: (props: any) => {
    mocks.props = props;
    return null;
  },
}));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ usePageUrlGenerator: () => () => "/accounts" }));
vi.mock("@carlonicora/nextjs-jsonapi/core", async (orig) => ({
  ...(await orig<typeof import("@carlonicora/nextjs-jsonapi/core")>()),
  Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({
    company: { id: "c1" },
    hasPermissionToModule: ({ module, action }: any) => perms.allowed.has(`${module.name}:${action}`),
  }),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => `T(${key})` }));
vi.mock("../../data/AccountService", () => ({ AccountService: { delete: mocks.remove } }));

import { configureCrmUi, type CrmUiConfig } from "../../../config/crm.ui.config";
import AccountDeleter from "./AccountDeleter";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: async () => undefined,
  FavouriteToggle: () => null,
  formatCurrency: () => "",
  parseCurrencyInput: () => 0,
  centsToInputValue: () => "",
};

describe("AccountDeleter refusals", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    perms.allowed = new Set(["Account:delete"]);
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rethrows a refused delete through the configured errorTranslator", async () => {
    configureCrmUi({ helpers, account: { errorTranslator: () => new Error("translated") } });
    mocks.remove.mockRejectedValueOnce(new Error("409"));
    render(<AccountDeleter account={{ id: "a1" } as any} />);
    await expect(mocks.props.deleteFunction()).rejects.toThrow("translated");
    expect(mocks.remove).toHaveBeenCalledWith({ accountId: "a1" });
  });

  it("rethrows the error unchanged without an errorTranslator", async () => {
    configureCrmUi({ helpers });
    const refusal = new Error("409");
    mocks.remove.mockRejectedValueOnce(refusal);
    render(<AccountDeleter account={{ id: "a1" } as any} />);
    await expect(mocks.props.deleteFunction()).rejects.toBe(refusal);
  });
});
