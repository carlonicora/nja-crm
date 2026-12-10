import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../contact-detail/components/lists/ContactDetailList", () => ({ default: () => null }));
vi.mock("../../../location/components/lists/LocationList", () => ({ default: () => null }));
vi.mock("../../contexts/PersonContext", () => ({
  usePersonContext: () => ({ reloadPerson: vi.fn(), setPerson: vi.fn() }),
}));
vi.mock("../../data/PersonService", () => ({ PersonService: {} }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ usePageUrlGenerator: () => () => "/url" }));
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({ useCurrentUserContext: () => ({ company: { id: "c1" } }) }));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  Badge: (p: { children?: ReactNode }) => <span>{p.children}</span>,
  EditableAvatar: () => null,
  getInitials: () => "AL",
  Link: (p: { children?: ReactNode; className?: string }) => <a className={p.className}>{p.children}</a>,
}));
vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return { ...actual, Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }) };
});

import type { PersonInterface } from "../../data/PersonInterface";
import { PersonContent } from "./PersonContent";

const person = {
  id: "p1",
  first_name: "Ada",
  last_name: "Lovelace",
  account: { id: "a1", name: "ACME", role: "CTO" },
} as unknown as PersonInterface;

describe("PersonContent", () => {
  it("renders the person's name in a large semibold line and the account section under a small uppercase h3", () => {
    const { container, getByText } = render(<PersonContent person={person} />);

    const name = getByText("Ada Lovelace");
    expect(name.tagName).toBe("DIV");
    expect(name.className).toBe("text-lg font-semibold");

    const label = container.querySelector("h3");
    expect(label?.textContent).toBe("features.person.sections.account");
    expect(label?.className).toBe("text-muted-foreground text-xs font-semibold tracking-wider uppercase");
  });

  it("renders the account link in the primary colour with hover underline", () => {
    const { container } = render(<PersonContent person={person} />);
    expect(container.querySelector("a")?.className).toBe("text-primary text-sm hover:underline");
  });
});
