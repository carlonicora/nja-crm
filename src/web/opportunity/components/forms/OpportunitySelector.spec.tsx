import { act, fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  // One stable list object: the selector's search callback depends on it.
  list: { data: [{ id: "o2", name: "Second opportunity" }], search: async () => {} },
}));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({
  useDebounce: (fn: unknown) => fn,
  useDataListRetriever: () => m.list,
}));
vi.mock("../../../crm.registry", () => ({ CrmModules: { Opportunity: { name: "opportunities" } } }));
vi.mock("../../data/OpportunityService", () => ({ OpportunityService: { findMany: vi.fn() } }));

import OpportunitySelector from "./OpportunitySelector";

type Value = { id: string; name: string } | undefined;
let current: ReturnType<typeof useForm<{ opp: Value }>> | undefined;

function Harness({ disabled, onChange }: { disabled?: boolean; onChange?: (o?: unknown) => void }) {
  const form = useForm<{ opp: Value }>({ defaultValues: { opp: { id: "o1", name: "First opportunity" } } });
  current = form;
  return <OpportunitySelector id="opp" form={form} label="Opportunity" disabled={disabled} onChange={onChange} />;
}

function trigger(): HTMLElement {
  return screen.getByText("First opportunity").closest("[data-slot=popover-trigger]") as HTMLElement;
}

describe("OpportunitySelector", () => {
  it("enabled: the trigger opens the list and the clear icon clears the value", async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);

    await act(async () => {
      fireEvent.click(trigger());
    });
    expect(await screen.findByText("Second opportunity")).toBeTruthy();

    await act(async () => {
      fireEvent.click(container.querySelector("svg.lucide-circle-x")!);
    });
    expect(onChange).toHaveBeenCalledWith(undefined);
    expect(current!.getValues("opp")).toBeUndefined();
    // A clear is the user's change: closing the editor must ask before discarding it.
    expect(current!.getFieldState("opp").isDirty).toBe(true);
  });

  it("disabled: the trigger is disabled and opens nothing, and the value cannot be cleared", async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness disabled onChange={onChange} />);

    expect(trigger()).toHaveProperty("disabled", true);
    await act(async () => {
      fireEvent.click(trigger());
    });
    expect(screen.queryByText("Second opportunity")).toBeNull();

    expect(container.querySelector("svg.lucide-circle-x")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    expect(current!.getValues("opp")).toEqual({ id: "o1", name: "First opportunity" });
  });
});
