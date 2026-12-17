import { act, fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  // The selector reads `data.data`; the test swaps it to simulate the stages arriving after the list opened.
  list: { data: [] as unknown[], search: async () => {} },
}));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({
  useDebounce: (fn: unknown) => fn,
  useDataListRetriever: () => m.list,
}));
vi.mock("../../../crm.registry", () => ({ CrmModules: { PipelineStage: { name: "pipeline-stages" } } }));
vi.mock("../../data/PipelineStageService", () => ({
  PipelineStageService: { findMany: vi.fn(), findManyByPipeline: vi.fn() },
}));

import PipelineStageSelector from "./PipelineStageSelector";

type Value = { id: string; name: string } | undefined;
let current: ReturnType<typeof useForm<{ stage: Value }>> | undefined;

function Harness() {
  const form = useForm<{ stage: Value }>({ defaultValues: { stage: undefined } });
  current = form;
  return <PipelineStageSelector id="stage" form={form} label="Stage" placeholder="Pick a stage" pipelineId="p1" />;
}

const STAGES = [
  { id: "s-open", name: "Open", percentage: 10, isLost: false, isWon: false },
  { id: "s-won", name: "Won", percentage: 100, isLost: false, isWon: true },
];

describe("PipelineStageSelector: the automatic first-stage pick", () => {
  it("leaves the list the user opened open when the stages arrive", async () => {
    m.list.data = [];
    const { rerender } = render(<Harness />);

    // The user opens the list before the pipeline's stages have loaded.
    await act(async () => {
      fireEvent.click(screen.getByText("Pick a stage").closest("[data-slot=popover-trigger]") as HTMLElement);
    });

    // The stages arrive: the first one is picked for the user...
    m.list.data = STAGES;
    await act(async () => {
      rerender(<Harness />);
    });
    expect(current!.getValues("stage")).toEqual({ id: "s-open", name: "Open" });

    // ...and the list stays open under their click.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(screen.getByRole("option", { name: "Won" })).toBeTruthy();
  });
});
