import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const perms = vi.hoisted(() => ({ allowed: new Set<string>() })); // entries "<ModuleName>:<action>"
const mocks = vi.hoisted(() => ({ locale: "en", deleterType: undefined as string | undefined }));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => mocks.locale,
}));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ usePageUrlGenerator: () => () => "/url" }));
// This spec's Modules mock prefixes names with "module-"; the permission set uses the bare module name.
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({
    company: { id: "c1" },
    hasPermissionToModule: ({ module, action }: any) =>
      perms.allowed.has(`${String(module.name).replace(/^module-/, "")}:${action}`),
  }),
}));
vi.mock("./forms/PipelineStageEditor", () => ({ default: () => null }));
vi.mock("../../pipeline-stage/data/PipelineStageService", () => ({ PipelineStageService: {} }));
// Every component renders its children; Badge exposes its variant and CommonDeleter records its type.
vi.mock("@carlonicora/nextjs-jsonapi/components", () => {
  const Passthrough = (p: { children?: ReactNode; onClick?: () => void }) => (
    <div onClick={p.onClick}>{p.children}</div>
  );
  const stubs: Record<string, unknown> = {
    Badge: (p: { children?: ReactNode; variant?: string }) => <span data-variant={p.variant}>{p.children}</span>,
    CommonDeleter: (p: { type: string }) => {
      mocks.deleterType = p.type;
      return null;
    },
    TableCellAvatar: () => null,
    KanbanItem: (p: { children?: ReactNode; asHandle?: boolean }) => (
      <div data-testid="kanban-item" data-handle={String(!!p.asHandle)}>
        {p.children}
      </div>
    ),
  };
  return new Proxy(stubs, {
    get: (target, key) => (key === "then" ? undefined : (target[key as string] ?? Passthrough)),
    has: () => true,
  });
});
vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return { ...actual, Modules: new Proxy({}, { get: (_t, key) => ({ name: `module-${String(key)}` }) }) };
});

import { configureCrmUi, type CrmUiConfig } from "../../config/crm.ui.config";
import PipelineStageColumn from "./PipelineStageColumn";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: vi.fn().mockResolvedValue(undefined),
  FavouriteToggle: () => null,
  formatCurrency: (cents: number) => String(cents),
  parseCurrencyInput: (input: string) => Number(input),
  centsToInputValue: (cents: number) => String(cents),
};

const createdAt = new Date(2026, 0, 15);

function renderColumn(stage: Record<string, unknown>) {
  const opportunity: any = {
    id: "o1",
    name: "OPP-1",
    value: 100,
    createdAt,
    account: { id: "a1", name: "ACME", image: undefined },
  };
  return render(
    <PipelineStageColumn
      stage={{ id: "s1", name: "Won", percentage: 100, color: "green-500", ...stage } as any}
      pipelineId="p1"
      pipeline={{ id: "p1", currency: "EUR" } as any}
      opportunityIds={["o1"]}
      opportunityMap={new Map([["o1", opportunity]])}
      onStageUpdated={() => undefined}
      onStageDeleted={() => undefined}
    />,
  );
}

describe("PipelineStageColumn", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    configureCrmUi({ helpers });
    mocks.locale = "en";
    mocks.deleterType = undefined;
    perms.allowed = new Set(["PipelineStage:update", "PipelineStage:delete", "Opportunity:update"]);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the quoted, won and lost flags as coloured text", () => {
    renderColumn({ is_quoted: true, is_won: true, is_lost: true });

    expect(screen.getByText("features.pipelinestage.fields.is_quoted.label").className).toBe("text-xs text-blue-500");
    expect(screen.getByText("features.pipelinestage.fields.is_won.label").className).toBe("text-xs text-green-500");
    expect(screen.getByText("features.pipelinestage.fields.is_lost.label").className).toBe("text-xs text-red-500");
  });

  it("formats the creation date in the current locale", () => {
    mocks.locale = "it";
    const italian = createdAt.toLocaleDateString("it", { dateStyle: "medium" });
    const english = createdAt.toLocaleDateString("en", { dateStyle: "medium" });

    const { container, unmount } = renderColumn({});
    expect(container.querySelector("time")?.textContent).toBe(italian);
    unmount();

    mocks.locale = "en";
    const again = renderColumn({});
    expect(again.container.querySelector("time")?.textContent).toBe(english);
  });

  it("names the stage deleter after the pipeline stage module", () => {
    renderColumn({});

    fireEvent.click(screen.getByText("generic.delete"));

    expect(mocks.deleterType).toBe("module-PipelineStage");
  });

  it("hides stage edit and delete without the PipelineStage actions", () => {
    perms.allowed = new Set(["Opportunity:update"]);
    renderColumn({});

    expect(screen.queryByText("generic.edit")).toBeNull();
    expect(screen.queryByText("generic.delete")).toBeNull();
  });

  it("cards cannot be dragged without Opportunity update", () => {
    perms.allowed = new Set(["PipelineStage:update"]);
    const { unmount } = renderColumn({});
    expect(screen.getByTestId("kanban-item")).toHaveAttribute("data-handle", "false");
    unmount();

    perms.allowed = new Set(["PipelineStage:update", "Opportunity:update"]);
    renderColumn({});
    expect(screen.getByTestId("kanban-item")).toHaveAttribute("data-handle", "true");
  });
});
