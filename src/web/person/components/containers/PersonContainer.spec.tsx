import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ tabs: [] as any[] }));

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return {
    ...actual,
    Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }),
  };
});
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  RoundPageContainer: (props: any) => {
    mocks.tabs = props.tabs;
    return null;
  },
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("../../contexts/PersonContext", () => ({
  usePersonContext: () => ({ person: { id: "p1", name: "Ann" } }),
}));
vi.mock("../details/PersonContent", () => ({ PersonContent: () => null }));
vi.mock("../../../opportunity/components/lists/OpportunityList", () => ({ default: () => null }));

import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { configureCrmUi, type CrmUiConfig } from "../../../config/crm.ui.config";
import PersonContainer from "./PersonContainer";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: async () => undefined,
  FavouriteToggle: () => null,
  formatCurrency: () => "",
  parseCurrencyInput: () => 0,
  centsToInputValue: () => "",
};

describe("PersonContainer configured tabs", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    mocks.tabs = [];
    configureCrmUi({
      helpers,
      person: {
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
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("passes a configured tab's modules and action to the page container", () => {
    render(<PersonContainer />);
    expect(mocks.tabs.map((tab) => tab.sectionKey ?? tab.key?.name ?? tab.label)).toEqual([
      "ui.labels.details",
      "Opportunity",
      "x",
    ]);
    expect(mocks.tabs[2].modules).toEqual([{ name: "Task" }]);
    expect(mocks.tabs[2].action).toBe("update");
  });
});
