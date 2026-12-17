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
vi.mock("../../../crm.registry", () => ({ CrmModules: { Pipeline: { name: "pipelines" } } }));
vi.mock("../../data/PipelineService", () => ({
  PipelineService: { findMany: vi.fn() },
}));

import PipelineSelector from "./PipelineSelector";

type Value = { id: string; name: string } | undefined;
let current: ReturnType<typeof useForm<{ stage: Value }>> | undefined;

function Harness() {
  const form = useForm<{ stage: Value }>({ defaultValues: { stage: undefined } });
  current = form;
  return <PipelineSelector id="stage" form={form} label="Pipeline" placeholder="Pick a stage" />;
}

// The selector picks a pipeline for the user only when the company has exactly one.
const STAGES = [{ id: "s-open", name: "Open" }];

describe("PipelineSelector: the automatic pick of the only pipeline", () => {
  it("leaves the list the user opened open when the pipelines arrive", async () => {
    m.list.data = [];
    const { rerender } = render(<Harness />);

    // The user opens the list before the pipelines have loaded.
    await act(async () => {
      fireEvent.click(screen.getByText("Pick a stage").closest("[data-slot=popover-trigger]") as HTMLElement);
    });

    // The only pipeline arrives: it is picked for the user...
    m.list.data = STAGES;
    await act(async () => {
      rerender(<Harness />);
    });
    expect(current!.getValues("stage")).toEqual({ id: "s-open", name: "Open" });

    // ...and the list stays open under their click.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(screen.getByRole("option", { name: "Open" })).toBeTruthy();
  });
});

describe("PipelineSelector: dirty state", () => {
  it("the automatic pick of the only pipeline leaves the form clean", async () => {
    m.list.data = STAGES;
    await act(async () => {
      render(<Harness />);
    });
    expect(current!.getValues("stage")).toEqual({ id: "s-open", name: "Open" });
    expect(current!.getFieldState("stage").isDirty).toBe(false);
  });

  it("a pick by the user marks the form dirty, and so does a clear", async () => {
    m.list.data = [
      { id: "p1", name: "First" },
      { id: "p2", name: "Second" },
    ];
    const { container } = render(<Harness />);

    await act(async () => {
      fireEvent.click(screen.getByText("Pick a stage").closest("[data-slot=popover-trigger]") as HTMLElement);
    });
    await act(async () => {
      fireEvent.click(await screen.findByRole("option", { name: "Second" }));
    });
    expect(current!.getValues("stage")).toEqual({ id: "p2", name: "Second" });
    expect(current!.getFieldState("stage").isDirty).toBe(true);

    // Saved as the starting value, so clearing it is a change.
    await act(async () => {
      current!.reset({ stage: { id: "p2", name: "Second" } });
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    await act(async () => {
      fireEvent.click(container.querySelector("svg.lucide-circle-x")!);
    });
    expect(current!.getValues("stage")).toBeUndefined();
    expect(current!.getFieldState("stage").isDirty).toBe(true);
  });
});
