import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const perms = vi.hoisted(() => ({ allowed: new Set<string>() })); // entries "<ModuleName>:<action>"

vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({
    company: { id: "c1" },
    hasPermissionToModule: ({ module, action }: any) => perms.allowed.has(`${module.name}:${action}`),
  }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/core", async (orig) => ({
  ...(await orig<typeof import("@carlonicora/nextjs-jsonapi/core")>()),
  Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }),
}));
vi.mock("../../../pipeline-stage/data/PipelineStageService", () => ({
  PipelineStageService: { findManyByPipeline: () => Promise.resolve([]) },
}));
vi.mock("../../data/OpportunityService", () => ({ OpportunityService: { patch: vi.fn() } }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  Select: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  SelectTrigger: ({ children }: { children?: ReactNode }) => <button role="combobox">{children}</button>,
  SelectValue: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  SelectContent: () => null,
  SelectItem: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  errorToast: vi.fn(),
}));

import { OpportunityPipelineStageSelect } from "./OpportunityPipelineStageSelect";

const stage = { id: "s1", name: "Won", percentage: 100, color: "#0f0", pipeline: { id: "pl1" } } as any;

describe("OpportunityPipelineStageSelect", () => {
  beforeEach(() => {
    perms.allowed = new Set();
  });

  it("is read-only without Opportunity update", () => {
    render(<OpportunityPipelineStageSelect opportunityId="o1" pipelineStage={stage} onStageChanged={vi.fn()} />);

    fireEvent.mouseEnter(screen.getByTestId("opportunity-stage-readonly"));

    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("Won (100%)")).toBeInTheDocument();
  });

  it("offers the select with Opportunity update", () => {
    perms.allowed = new Set(["Opportunity:update"]);
    const { container } = render(
      <OpportunityPipelineStageSelect opportunityId="o1" pipelineStage={stage} onStageChanged={vi.fn()} />,
    );

    fireEvent.mouseEnter(container.firstChild as Element);

    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });
});
