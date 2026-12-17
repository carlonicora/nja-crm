import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  opportunity: { id: "o1", name: "OPP-1" } as any,
  allowed: new Set<string>(["read", "delete"]),
  tabs: [] as any[],
}));

vi.mock("../details/OpportunityContent", () => ({ OpportunityContent: () => <div data-testid="details" /> }));
vi.mock("../../contexts/OpportunityContext", () => ({
  useOpportunityContext: () => ({ opportunity: mocks.opportunity }),
}));
vi.mock(
  "@carlonicora/nextjs-jsonapi/contexts",
  () =>
    new Proxy(
      {
        useCurrentUserContext: () => ({
          hasPermissionToModule: ({ action }: { action: string }) => mocks.allowed.has(action),
        }),
        then: undefined,
      },
      { has: () => true },
    ),
);
// The page container is replaced by a stub that lists its tabs in order.
vi.mock(
  "@carlonicora/nextjs-jsonapi/components",
  () =>
    new Proxy(
      {
        RoundPageContainer: (p: { tabs: Array<{ label: string; sectionKey?: string; content: unknown }> }) => {
          mocks.tabs = p.tabs;
          return (
            <ul>
              {p.tabs.map((tab) => (
                <li key={tab.sectionKey ?? tab.label} data-testid="tab" data-section={tab.sectionKey ?? ""}>
                  {tab.label}
                </li>
              ))}
            </ul>
          );
        },
        then: undefined,
      },
      { has: () => true },
    ),
);
vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return { ...actual, Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }) };
});

import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { configureCrmUi, type CrmUiConfig } from "../../../config/crm.ui.config";
import OpportunityContainer from "./OpportunityContainer";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: vi.fn().mockResolvedValue(undefined),
  FavouriteToggle: () => null,
  formatCurrency: (cents: number) => String(cents),
  parseCurrencyInput: (input: string) => Number(input),
  centsToInputValue: (cents: number) => String(cents),
};

describe("OpportunityContainer", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    mocks.allowed = new Set(["read", "delete"]);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows Details, then the configured tabs in array order", () => {
    configureCrmUi({
      helpers,
      opportunity: {
        tabs: [
          { key: "quotes", label: (t) => t("entities.quotes"), content: () => null },
          { key: "Activity", label: () => "Activity", content: () => null },
          { key: "Tasks", label: () => "Tasks", content: () => null },
        ],
      },
    });

    render(<OpportunityContainer />);

    const tabs = screen.getAllByTestId("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["ui.labels.details", "entities.quotes", "Activity", "Tasks"]);
    expect(tabs.map((tab) => tab.getAttribute("data-section"))).toEqual(["", "quotes", "Activity", "Tasks"]);
  });

  it("passes a configured tab's modules and action to the page container", () => {
    configureCrmUi({
      helpers,
      opportunity: {
        tabs: [
          {
            key: "x",
            label: () => "X",
            content: () => null,
            modules: [{ name: "Task" } as any],
            action: Action.Update,
          },
        ],
      },
    });

    render(<OpportunityContainer />);

    expect(mocks.tabs[1].modules).toEqual([{ name: "Task" }]);
    expect(mocks.tabs[1].action).toBe("update");
  });

  it("shows only Details when no tab is configured", () => {
    configureCrmUi({ helpers });

    render(<OpportunityContainer />);

    expect(screen.getAllByTestId("tab").map((tab) => tab.textContent)).toEqual(["ui.labels.details"]);
  });

  it("shows the detail to a user who can read the opportunity but not delete it", () => {
    configureCrmUi({ helpers });
    mocks.allowed = new Set(["read"]);

    render(<OpportunityContainer />);

    expect(screen.getAllByTestId("tab").map((tab) => tab.textContent)).toEqual(["ui.labels.details"]);
  });

  it("shows nothing to a user who cannot read the opportunity", () => {
    configureCrmUi({ helpers });
    mocks.allowed = new Set();

    render(<OpportunityContainer />);

    expect(screen.queryAllByTestId("tab")).toHaveLength(0);
  });
});
