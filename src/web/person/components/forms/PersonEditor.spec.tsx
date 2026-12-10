import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sheet: { props: undefined as any },
  uploader: { props: undefined as any },
  create: vi.fn(),
  update: vi.fn(),
  patchImage: vi.fn(),
  upload: vi.fn(),
}));

vi.mock("../../data/PersonService", () => ({
  PersonService: { create: mocks.create, update: mocks.update, patchImage: mocks.patchImage },
}));
vi.mock("next-intl", () => ({
  useTranslations: () => Object.assign((key: string) => key, { raw: () => [] }),
}));
vi.mock("../../../account/components/forms/AccountSelector", () => ({ default: () => null }));
vi.mock("../../../account/components/details/AccountSummaryCard", () => ({ AccountSummaryCard: () => null }));
vi.mock("./PersonContactDetailsStep", () => ({ default: () => null }));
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
        FileUploader: (p: any) => {
          mocks.uploader.props = p;
          return <div>{p.children}</div>;
        },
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
    S3Service: { upload: mocks.upload },
    Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }),
  };
});

import { configureCrm } from "../../../config/crm.config";
import { configureCrmUi, type CrmUiConfig } from "../../../config/crm.ui.config";
import PersonEditor from "./PersonEditor";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: vi.fn().mockResolvedValue(undefined),
  FavouriteToggle: () => null,
  formatCurrency: () => "",
  parseCurrencyInput: () => 0,
  centsToInputValue: () => "",
};

const PERSON = {
  id: "p1",
  first_name: "Ada",
  last_name: "Lovelace",
  image: "companies/c1/persons/p1/p1.old.png",
  account: { id: "a1", name: "ACME" },
  related: () => undefined,
} as any;

const UPDATED = { id: "p1", first_name: "Ada" };
const PATCHED = { id: "p1", first_name: "Ada", image: "new" };

describe("PersonEditor", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    configureCrm({ currencies: { options: ["EUR"], labels: { EUR: "Euro" } } });
    configureCrmUi({ helpers });
    mocks.sheet.props = undefined;
    mocks.uploader.props = undefined;
    mocks.upload.mockReset().mockResolvedValue(undefined);
    mocks.create.mockReset().mockResolvedValue(UPDATED);
    mocks.update.mockReset().mockResolvedValue(UPDATED);
    mocks.patchImage.mockReset().mockResolvedValue(PATCHED);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("edit without a new photo sends no image and does not patch the image", async () => {
    render(<PersonEditor person={PERSON} />);

    const values = { ...mocks.sheet.props.form.getValues(), first_name: "Ada" };
    let result: unknown;
    await act(async () => {
      result = await mocks.sheet.props.onSubmit(values);
    });

    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.update.mock.calls[0][0]).not.toHaveProperty("image");
    expect(mocks.patchImage).not.toHaveBeenCalled();
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(result).toBe(UPDATED);
  });

  it("edit with a new photo uploads it, updates without image, then patches the image with the key", async () => {
    const file = new File(["x"], "me.png", { type: "image/png" });
    render(<PersonEditor person={PERSON} />);

    act(() => {
      mocks.uploader.props.onValueChange([file]);
    });

    const KEY = "companies/c1/persons/p1/p1.new.png";
    const values = { ...mocks.sheet.props.form.getValues(), image: KEY };
    let result: unknown;
    await act(async () => {
      result = await mocks.sheet.props.onSubmit(values);
    });

    expect(mocks.upload).toHaveBeenCalledWith({ key: KEY, contentType: "image/png", file, isPublic: true });
    expect(mocks.update.mock.calls[0][0]).not.toHaveProperty("image");
    expect(mocks.patchImage).toHaveBeenCalledWith({ id: "p1", image: KEY });
    expect(mocks.upload.mock.invocationCallOrder[0]).toBeLessThan(mocks.patchImage.mock.invocationCallOrder[0]);
    expect(mocks.update.mock.invocationCallOrder[0]).toBeLessThan(mocks.patchImage.mock.invocationCallOrder[0]);
    expect(result).toBe(PATCHED);
  });

  it("edit with the photo removed updates without image, then patches the image with an empty string", async () => {
    render(<PersonEditor person={PERSON} />);

    fireEvent.click(screen.getByText("ui.buttons.remove"));

    const values = mocks.sheet.props.form.getValues();
    await act(async () => {
      await mocks.sheet.props.onSubmit(values);
    });

    expect(mocks.update.mock.calls[0][0]).not.toHaveProperty("image");
    expect(mocks.patchImage).toHaveBeenCalledWith({ id: "p1", image: "" });
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("create keeps sending the image in the create body", async () => {
    const file = new File(["x"], "me.png", { type: "image/png" });
    render(<PersonEditor account={{ id: "a1", name: "ACME" } as any} />);

    // The person fields (and the uploader) show from step 2.
    fireEvent.click(screen.getAllByText("ui.buttons.next")[0]);
    act(() => {
      mocks.uploader.props.onValueChange([file]);
    });

    const KEY = "companies/c1/persons/p1/p1.new.png";
    const values = { ...mocks.sheet.props.form.getValues(), account: { id: "a1", name: "ACME" }, image: KEY };
    await act(async () => {
      await mocks.sheet.props.onSubmit(values);
    });

    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ image: KEY }));
    expect(mocks.patchImage).not.toHaveBeenCalled();
  });
});
