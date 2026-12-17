import { render, screen } from "@testing-library/react";
import { useEffect, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../inline/OpportunityPipelineStageSelect", () => ({ OpportunityPipelineStageSelect: () => null }));
vi.mock("../../contexts/OpportunityContext", () => ({
  useOpportunityContext: () => ({ reloadOpportunity: vi.fn() }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ usePageUrlGenerator: () => () => "/url" }));
vi.mock("@carlonicora/nextjs-jsonapi/components", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/components")>();
  return new Proxy(
    {
      AttributeElement: (p: { title: string; value: ReactNode }) => (
        <div data-testid={`attr-${p.title}`}>
          {p.title}
          {p.value}
        </div>
      ),
      Badge: (p: { children?: ReactNode }) => <span>{p.children}</span>,
      BlockNoteEditorContainer: () => <div data-testid="notes" />,
      Link: (p: { children?: ReactNode; className?: string }) => <a className={p.className}>{p.children}</a>,
      then: undefined,
    },
    { has: () => true },
  );
});
vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return { ...actual, Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }) };
});

import { configureCrmUi, type CrmUiConfig } from "../../../config/crm.ui.config";
import { OpportunityContent } from "./OpportunityContent";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: vi.fn().mockResolvedValue(undefined),
  FavouriteToggle: () => null,
  formatCurrency: (cents: number) => `EUR ${cents}`,
  parseCurrencyInput: (input: string) => Number(input),
  centsToInputValue: (cents: number) => String(cents),
};

function makeOpportunity(updatedAt: Date, overrides: Record<string, unknown> = {}): any {
  return {
    id: "o1",
    name: "OPP-1",
    source: "Web",
    value: 1000,
    notes: [{ type: "paragraph", content: [{ type: "text", text: "Call back in May", styles: {} }] }],
    expected_close_date: new Date(2026, 11, 31),
    closed_date: new Date(2026, 11, 31),
    account: { id: "a1", name: "ACME" },
    persons: [],
    pipelineStage: { id: "s1", is_won: false, is_lost: false },
    updatedAt,
    ...overrides,
  };
}

function before(a: HTMLElement, b: HTMLElement): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

const SOURCE = "attr-features.opportunity.fields.source.label";
const VALUE = "attr-features.opportunity.container.value";
const NOTES = "attr-features.opportunity.fields.notes.label";

describe("OpportunityContent", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the configured detail fields inside the Details grid, after source and before Value", () => {
    configureCrmUi({
      helpers,
      opportunity: { detailFields: () => <div data-testid="detail-fields" /> },
    });

    render(<OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1))} />);

    const fields = screen.getByTestId("detail-fields");
    expect(fields.parentElement).toBe(screen.getByTestId("opportunity-detail-value").parentElement);
    expect(before(screen.getByTestId(SOURCE), fields)).toBe(true);
    expect(before(fields, screen.getByTestId(VALUE))).toBe(true);
  });

  it("hides Value when the opportunity has none, like source", () => {
    configureCrmUi({ helpers });
    const { unmount } = render(
      <OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1), { value: undefined })} />,
    );
    expect(screen.queryByTestId(VALUE)).toBeNull();
    expect(screen.queryByTestId("opportunity-detail-value")).toBeNull();
    unmount();

    render(<OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1), { value: 12345 })} />);
    const wrapper = screen.getByTestId("opportunity-detail-value");
    expect(wrapper.contains(screen.getByTestId(VALUE))).toBe(true);
    expect(wrapper.textContent).toContain("EUR 12345");
  });

  it("renders each configured detail section before Notes", () => {
    configureCrmUi({
      helpers,
      opportunity: {
        detailSections: [() => <div data-testid="section-a" />, () => <div data-testid="section-b" />],
      },
    });

    render(<OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1))} />);

    const a = screen.getByTestId("section-a");
    const b = screen.getByTestId("section-b");
    expect(before(a, b)).toBe(true);
    expect(before(b, screen.getByTestId(NOTES))).toBe(true);
  });

  it("keeps the Notes block when the notes hold only empty blocks, as before the move", () => {
    configureCrmUi({ helpers });
    render(
      <OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1), { notes: [{ type: "paragraph" }] })} />,
    );
    expect(screen.getByTestId(NOTES)).toBeTruthy();
  });

  it("hides Notes when the opportunity has no notes", () => {
    configureCrmUi({ helpers });
    render(<OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1), { notes: undefined })} />);
    expect(screen.queryByTestId(NOTES)).toBeNull();
  });

  it("hides the expected close date when the opportunity has none, instead of showing today", () => {
    configureCrmUi({ helpers });
    const { container } = render(
      <OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1), { expected_close_date: undefined })} />,
    );
    expect(container.textContent).not.toContain("features.opportunity.container.expected_close");
  });

  it("renders neither and no loan text when nothing is configured", () => {
    configureCrmUi({ helpers });

    const { container } = render(<OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1))} />);

    expect(screen.queryByTestId("detail-fields")).toBeNull();
    expect(screen.queryByTestId("section-a")).toBeNull();
    expect(container.textContent?.toLowerCase()).not.toContain("loan");
    expect(screen.getByTestId(VALUE).textContent).toContain("EUR 1000");
  });

  it("mounts a detail section again when the re-read opportunity has a later updatedAt", () => {
    const mounts = vi.fn();
    function Section() {
      useEffect(() => {
        mounts();
      }, []);
      return <div data-testid="section-a" />;
    }
    configureCrmUi({ helpers, opportunity: { detailSections: [Section] } });

    const { rerender } = render(<OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1))} />);
    rerender(<OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 1))} />);
    expect(mounts).toHaveBeenCalledTimes(1);

    rerender(<OpportunityContent opportunity={makeOpportunity(new Date(2026, 0, 2))} />);
    expect(mounts).toHaveBeenCalledTimes(2);
  });

  it("labels its sections with the muted uppercase headings it had before the move", () => {
    configureCrmUi({ helpers });
    const opportunity = makeOpportunity(new Date(2026, 0, 1), {
      persons: [{ id: "p1", name: "Ada", is_primary: false }],
    });

    const { container } = render(<OpportunityContent opportunity={opportunity} />);

    const labels = [...container.querySelectorAll("span, h3")].filter(
      (el) => el.className === "text-muted-foreground text-xs font-semibold tracking-wider uppercase",
    );
    expect(labels.map((label) => [label.tagName, label.textContent])).toEqual([
      ["SPAN", "features.opportunity.container.pipeline_stage"],
      ["H3", "features.opportunity.sections.contacts"],
      ["H3", "features.opportunity.sections.details"],
    ]);
  });

  it("underlines its links on hover", () => {
    configureCrmUi({ helpers });
    const opportunity = makeOpportunity(new Date(2026, 0, 1), {
      persons: [{ id: "p1", name: "Ada", is_primary: false }],
    });

    const { container } = render(<OpportunityContent opportunity={opportunity} />);

    const links = [...container.querySelectorAll("a")];
    expect(links).toHaveLength(2);
    for (const link of links) expect(link.className).toBe("text-primary hover:underline");
  });
});
