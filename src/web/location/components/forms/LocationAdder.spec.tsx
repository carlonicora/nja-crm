import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const perms = vi.hoisted(() => ({ allowed: new Set<string>() })); // entries "<ModuleName>:<action>"
const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  patch: vi.fn(),
}));

vi.mock("../../data/LocationService", () => ({
  LocationService: { create: mocks.create, update: mocks.update, patch: mocks.patch },
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@carlonicora/nextjs-jsonapi/core", async (orig) => ({
  ...(await orig<typeof import("@carlonicora/nextjs-jsonapi/core")>()),
  Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({
    company: { id: "c1" },
    hasPermissionToModule: ({ module, action }: any) => perms.allowed.has(`${module.name}:${action}`),
  }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  Button: ({ children, onClick, disabled }: any) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  Dialog: ({ open, children }: any) => (open ? <div>{children}</div> : null),
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <div>{children}</div>,
  FormPlaceAutocomplete: () => null,
  errorToast: vi.fn(),
}));

import type { LocationInterface } from "../../data/LocationInterface";
import LocationAdder from "./LocationAdder";

describe("LocationAdder", () => {
  beforeEach(() => {
    perms.allowed = new Set(["Location:create", "Location:update"]);
  });

  // The inline edit only shows the address and the primary flag: a full update (PUT) would treat the
  // missing account and person links as empty and detach the location from the page it was edited on.
  it("saves an edited location with a PATCH of its attributes, never a PUT", async () => {
    mocks.patch.mockResolvedValue({ id: "l1" });
    const onSaved = vi.fn();
    const editItem = {
      id: "l1",
      address: "Via Roma 1, Milano",
      is_primary: true,
      city: "Milano",
      country_code: "IT",
    } as unknown as LocationInterface;

    render(<LocationAdder accountId="a1" editItem={editItem} open={true} onOpenChange={vi.fn()} onSaved={onSaved} />);

    await act(async () => {
      screen.getByText("ui.buttons.save").click();
    });

    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.patch).toHaveBeenCalledTimes(1);
    const payload = mocks.patch.mock.calls[0][0];
    expect(payload).toMatchObject({ id: "l1", address: "Via Roma 1, Milano", is_primary: true, city: "Milano" });
    expect(payload).not.toHaveProperty("accountId");
    expect(payload).not.toHaveProperty("personId");
    expect(onSaved).toHaveBeenCalled();
  });
});
