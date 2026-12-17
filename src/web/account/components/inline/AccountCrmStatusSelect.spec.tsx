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
vi.mock("../../data/AccountService", () => ({ AccountService: { patch: vi.fn() } }));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values?.value ? `${key}:${String(values.value)}` : key,
}));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  Select: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  SelectTrigger: ({ children }: { children?: ReactNode }) => <button role="combobox">{children}</button>,
  SelectValue: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  SelectContent: () => null,
  SelectItem: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  errorToast: vi.fn(),
}));

import { AccountCrmStatusSelect } from "./AccountCrmStatusSelect";

describe("AccountCrmStatusSelect", () => {
  beforeEach(() => {
    perms.allowed = new Set();
  });

  it("shows the new status when its status prop changes", () => {
    perms.allowed = new Set(["Account:update"]);
    const { rerender } = render(<AccountCrmStatusSelect accountId="a1" status="lead" />);
    expect(screen.getByText("features.account.fields.status.value:lead")).toBeInTheDocument();

    rerender(<AccountCrmStatusSelect accountId="a1" status="client" />);

    expect(screen.getByText("features.account.fields.status.value:client")).toBeInTheDocument();
  });

  it("is read-only without Account update: no select opens on hover", () => {
    render(<AccountCrmStatusSelect accountId="a1" status="lead" />);
    const el = screen.getByTestId("account-crm-status");
    expect(el).toHaveAttribute("data-readonly", "true");
    expect(el).toHaveAttribute("data-status", "lead");

    fireEvent.mouseEnter(el);

    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("features.account.fields.status.value:lead")).toBeInTheDocument();
  });

  it("marks the select editable and follows the status prop in data-status", () => {
    perms.allowed = new Set(["Account:update"]);
    const { rerender } = render(<AccountCrmStatusSelect accountId="a1" status="lead" />);
    rerender(<AccountCrmStatusSelect accountId="a1" status="client" />);

    const el = screen.getByTestId("account-crm-status");
    expect(el).toHaveAttribute("data-readonly", "false");
    expect(el).toHaveAttribute("data-status", "client");

    rerender(<AccountCrmStatusSelect accountId="a1" status={undefined} />);
    expect(screen.getByTestId("account-crm-status")).toHaveAttribute("data-status", "");
  });
});
