import { act, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ useDebounce: (fn: unknown) => fn }));
vi.mock("../../../person/data/PersonService", () => ({ PersonService: { findManyByAccount: vi.fn() } }));

import OpportunityPersonSelector from "./OpportunityPersonSelector";

type Entry = { id: string; display_name: string; role?: string; is_primary: boolean };
let current: ReturnType<typeof useForm<{ person: Entry[] }>> | undefined;

function Harness({ accountId, persons }: { accountId?: string; persons: Entry[] }) {
  const form = useForm<{ person: Entry[] }>({ defaultValues: { person: persons } });
  current = form;
  return <OpportunityPersonSelector id="person" form={form} accountId={accountId} label="Persons" isRequired />;
}

const two: Entry[] = [
  { id: "p1", display_name: "Ada Lovelace", is_primary: true },
  { id: "p2", display_name: "Alan Turing", is_primary: false },
];

describe("OpportunityPersonSelector", () => {
  it("renders no label of its own: the editor renders the label above it", () => {
    render(<Harness accountId="a1" persons={[]} />);

    expect(screen.queryByText("Persons")).toBeNull();
  });

  it("asks for an account first while no account is chosen", () => {
    render(<Harness persons={[]} />);

    const hint = screen.getByText("features.opportunity.wizard.select_account_first");
    expect(hint.parentElement?.className).toBe("flex flex-col gap-y-2");
    expect(screen.queryByText("Persons")).toBeNull();
  });

  it("shows the validation error as small destructive text", () => {
    render(<Harness accountId="a1" persons={[]} />);

    act(() => {
      current!.setError("person", { message: "Pick a person" });
    });

    const error = screen.getByText("Pick a person");
    expect(error.tagName).toBe("P");
    expect(error.className).toBe("text-destructive text-xs");
  });

  it("shows each person in bold and wraps each primary-contact radio in its label", () => {
    render(<Harness accountId="a1" persons={two} />);

    expect(screen.getByText("Ada Lovelace").className).toBe("font-semibold");
    const labels = screen.getAllByText("features.opportunity.wizard.primary_contact");
    expect(labels).toHaveLength(2);
    for (const label of labels) {
      expect(label.tagName).toBe("LABEL");
      expect(label.className).toBe("text-muted-foreground flex shrink-0 items-center gap-x-1.5 text-xs");
    }
  });
});
