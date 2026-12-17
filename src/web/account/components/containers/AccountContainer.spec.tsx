import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ tabs: [] as any[], shared: undefined as any, allowed: new Set<string>() }));

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return {
    ...actual,
    Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }),
    rehydrate: (_module: unknown, data: unknown) => data,
  };
});
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  RoundPageContainer: (props: any) => {
    mocks.tabs = props.tabs;
    return null;
  },
}));
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({
    hasPermissionToModule: ({ action }: { action: string }) => mocks.allowed.has(action),
  }),
  SharedProvider: ({ value, children }: any) => {
    mocks.shared = value;
    return children;
  },
}));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ usePageUrlGenerator: () => () => "/accounts" }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("../../data/AccountService", () => ({ AccountService: {} }));
vi.mock("../details/AccountContent", () => ({ AccountContent: () => null }));
vi.mock("../forms/AccountDeleter", () => ({ default: () => null }));
vi.mock("../forms/AccountEditor", () => ({ default: () => null }));
vi.mock("../../../person/components/lists/PersonList", () => ({ default: () => null }));
vi.mock("../../../opportunity/components/lists/OpportunityList", () => ({ default: () => null }));

import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { configureCrmUi, type CrmUiConfig } from "../../../config/crm.ui.config";
import { AccountProvider } from "../../contexts/AccountContext";
import AccountContainer from "./AccountContainer";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: async () => undefined,
  FavouriteToggle: () => null,
  formatCurrency: () => "",
  parseCurrencyInput: () => 0,
  centsToInputValue: () => "",
};

const renderAccount = (account_types: string[]) =>
  render(
    <AccountProvider dehydratedAccount={{ id: "a1", name: "ACME", account_types } as any}>
      <AccountContainer />
    </AccountProvider>,
  );

describe("AccountContainer configured tabs and header actions", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    mocks.tabs = [];
    mocks.allowed = new Set(["read", "delete"]);
    configureCrmUi({
      helpers,
      account: {
        tabs: [
          {
            key: "x",
            label: () => "X",
            content: () => <div>x</div>,
            visible: (a) => a.account_types.includes("client"),
            modules: [{ name: "Task" } as any],
            action: Action.Update,
          },
        ],
        headerActions: [
          { key: "hidden", render: () => <span>hidden</span>, visible: () => false },
          { key: "shown", render: () => <span>shown</span> },
        ],
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows a configured tab for a client, after the package's own tabs in today's order", () => {
    renderAccount(["client"]);
    expect(mocks.tabs.map((tab) => tab.sectionKey ?? tab.key?.name ?? tab.label)).toEqual([
      "ui.labels.details",
      "Person",
      "Opportunity",
      "x",
    ]);
    expect(mocks.tabs[3].label).toBe("X");
  });

  it("passes a configured tab's modules and action to the page container", () => {
    renderAccount(["client"]);
    expect(mocks.tabs[3].modules).toEqual([{ name: "Task" }]);
    expect(mocks.tabs[3].action).toBe("update");
  });

  it("hides a configured tab whose visible rule is false", () => {
    renderAccount(["supplier"]);
    expect(mocks.tabs.map((tab) => tab.sectionKey ?? tab.key?.name ?? tab.label)).toEqual([
      "ui.labels.details",
      "Person",
      "Opportunity",
    ]);
  });

  it("renders only the header actions whose visible rule passes", () => {
    renderAccount(["client"]);
    const keys = (mocks.shared.title.functions as any[]).map((element) => element.key);
    expect(keys).toContain("shown");
    expect(keys).not.toContain("hidden");
  });

  it("shows the detail to a user who can read the account but not delete it", () => {
    mocks.allowed = new Set(["read"]);
    renderAccount(["client"]);
    expect(mocks.tabs[0].label).toBe("ui.labels.details");
  });

  it("shows nothing to a user who cannot read the account", () => {
    mocks.allowed = new Set();
    renderAccount(["client"]);
    expect(mocks.tabs).toEqual([]);
  });
});
