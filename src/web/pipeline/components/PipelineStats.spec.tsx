import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  Card: (p: { children?: ReactNode }) => <div>{p.children}</div>,
  CardContent: (p: { children?: ReactNode }) => <div>{p.children}</div>,
}));

import { configureCrmUi, type CrmUiConfig } from "../../config/crm.ui.config";
import PipelineStats from "./PipelineStats";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: vi.fn().mockResolvedValue(undefined),
  FavouriteToggle: () => null,
  formatCurrency: (cents: number) => `EUR ${cents}`,
  parseCurrencyInput: (input: string) => Number(input),
  centsToInputValue: (cents: number) => String(cents),
};

const opportunity = (value: number, stage: { is_won?: boolean; is_lost?: boolean }, accountId: string): any => ({
  value,
  pipelineStage: { is_won: false, is_lost: false, ...stage },
  account: { id: accountId },
});

describe("PipelineStats", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    configureCrmUi({ helpers });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the figures as before the CRM move, with total sales in the same colour as the others", () => {
    const { container } = render(
      <PipelineStats
        currency="EUR"
        opportunities={[opportunity(100, {}, "a1"), opportunity(300, { is_won: true }, "a2")]}
      />,
    );

    const figures = [...container.querySelectorAll(".text-3xl")];
    expect(figures.map((figure) => figure.textContent?.trim())).toEqual(["2", "EUR 100", "1", "2", "EUR 300"]);
    // Before the move total sales used text-accent, a pale background token that made the figure unreadable.
    expect(container.innerHTML).not.toMatch(/text-accent/);
    expect(container.querySelectorAll(".text-muted-foreground.text-sm")).toHaveLength(5);
  });
});
