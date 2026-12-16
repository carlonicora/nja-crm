import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sheet: { props: undefined as any },
  create: vi.fn(),
  update: vi.fn(),
  patchImage: vi.fn(),
  createContactDetail: vi.fn(),
  createLocation: vi.fn(),
  stepData: {
    contactDetails: [
      { id: "cd-1", value: "ada@example.com", contactDetailType: "email", label: "work", isPrimary: true },
    ],
    locations: [{ id: "loc-1", address: "1 Analytical Way", is_primary: true }],
  },
}));

vi.mock("../../data/PersonService", () => ({
  PersonService: { create: mocks.create, update: mocks.update, patchImage: mocks.patchImage },
}));
vi.mock("../../../contact-detail/data/ContactDetailService", () => ({
  ContactDetailService: { create: mocks.createContactDetail },
}));
vi.mock("../../../location/data/LocationService", () => ({
  LocationService: { create: mocks.createLocation },
}));
vi.mock("./PersonContactDetailsStep", async () => {
  const { forwardRef, useImperativeHandle } = await import("react");
  const Step = forwardRef((_props: unknown, ref) => {
    useImperativeHandle(ref, () => ({ getData: () => mocks.stepData, isDirty: () => true, reset: () => undefined }));
    return null;
  });
  return { default: Step };
});
vi.mock("next-intl", () => ({
  useTranslations: () => Object.assign((key: string) => key, { raw: () => [] }),
}));
vi.mock("../../../account/components/forms/AccountSelector", () => ({ default: () => null }));
vi.mock("../../../account/components/details/AccountSummaryCard", () => ({ AccountSummaryCard: () => null }));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ useI18nRouter: () => ({ push: vi.fn() }) }));
vi.mock(
  "@carlonicora/nextjs-jsonapi/contexts",
  () =>
    new Proxy(
      {
        useCurrentUserContext: () => ({ company: { id: "c1" }, hasPermissionToModule: () => true }),
        then: undefined,
      },
      { has: () => true },
    ),
);
vi.mock(
  "@carlonicora/nextjs-jsonapi/components",
  () =>
    new Proxy(
      {
        EditorSheet: (p: any) => {
          mocks.sheet.props = p;
          return <div>{p.children}</div>;
        },
        FileUploader: (p: any) => <div>{p.children}</div>,
        FileInput: (p: any) => <div>{p.children}</div>,
        Button: (p: any) => (
          <button type="button" onClick={p.onClick}>
            {p.children}
          </button>
        ),
        errorToast: vi.fn(),
        then: undefined,
      } as Record<string, unknown>,
      {
        has: () => true,
        get: (target, key) => (key in target ? target[key as string] : () => null),
      },
    ),
);
vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return {
    ...actual,
    S3Service: { upload: vi.fn() },
    Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }),
  };
});

import { configureCrm } from "../../../config/crm.config";
import { configureCrmUi, type CrmUiConfig } from "../../../config/crm.ui.config";
import { Person } from "../../data/Person";
import PersonEditor from "./PersonEditor";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: vi.fn().mockResolvedValue(undefined),
  FavouriteToggle: () => null,
  formatCurrency: () => "",
  parseCurrencyInput: () => 0,
  centsToInputValue: () => "",
};

describe("PersonEditor create wizard links", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    configureCrm({ currencies: { options: ["EUR"], labels: { EUR: "Euro" } } });
    configureCrmUi({ helpers });
    mocks.sheet.props = undefined;
    mocks.create.mockReset().mockResolvedValue({ id: "p1" });
    mocks.createContactDetail.mockReset().mockResolvedValue(undefined);
    mocks.createLocation.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the contact details and locations it creates under contactdetails and locations", async () => {
    render(<PersonEditor account={{ id: "a1", name: "ACME" } as any} />);

    fireEvent.click(screen.getAllByText("ui.buttons.next")[0]);
    fireEvent.click(screen.getAllByText("ui.buttons.next")[0]);

    const values = {
      ...mocks.sheet.props.form.getValues(),
      account: { id: "a1", name: "ACME" },
      first_name: "Ada",
      last_name: "Lovelace",
    };
    await act(async () => {
      await mocks.sheet.props.onSubmit(values);
    });

    expect(mocks.createContactDetail).toHaveBeenCalledWith(expect.objectContaining({ id: "cd-1" }));
    expect(mocks.createLocation).toHaveBeenCalledWith(expect.objectContaining({ id: "loc-1" }));
    expect(mocks.create).toHaveBeenCalledTimes(1);

    const input = mocks.create.mock.calls[0][0];
    const relationships = new Person().createJsonApi(input).data.relationships;
    expect(relationships.contactdetails).toEqual({ data: [{ type: "ContactDetail", id: "cd-1" }] });
    expect(relationships.locations).toEqual({ data: [{ type: "Location", id: "loc-1" }] });
  });
});
