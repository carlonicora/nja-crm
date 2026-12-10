import { act, render } from "@testing-library/react";
import { forwardRef, useImperativeHandle } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sheet: { props: undefined as any },
  create: vi.fn(),
  patch: vi.fn(),
  upload: vi.fn(),
  imageData: { file: null as File | null, contentType: null as string | null, wasReset: false },
}));

vi.mock("../../data/AccountService", () => ({
  AccountService: { create: mocks.create, patch: mocks.patch, removeRelated: vi.fn() },
}));
vi.mock("./AccountFormContent", () => ({
  default: forwardRef(function AccountFormContentStub(_props: unknown, ref) {
    useImperativeHandle(ref, () => ({
      getImageData: () => mocks.imageData,
      getAddressComponents: () => ({}),
      isDirty: () => false,
      reset: () => undefined,
    }));
    return null;
  }),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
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
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  EditorSheet: (p: any) => {
    mocks.sheet.props = p;
    return <div>{p.children}</div>;
  },
}));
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
import AccountEditor from "./AccountEditor";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: vi.fn().mockResolvedValue(undefined),
  FavouriteToggle: () => null,
  formatCurrency: () => "",
  parseCurrencyInput: () => 0,
  centsToInputValue: () => "",
};

describe("AccountEditor", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    configureCrm({ currencies: { options: ["EUR"], labels: { EUR: "Euro" } } });
    configureCrmUi({ helpers });
    mocks.sheet.props = undefined;
    mocks.imageData = { file: null, contentType: null, wasReset: false };
    mocks.upload.mockReset().mockResolvedValue(undefined);
    mocks.create.mockReset().mockResolvedValue({ id: "a1" });
    mocks.patch.mockReset().mockResolvedValue({ id: "a1" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uploads a new image through the library S3 service before saving", async () => {
    const file = new File(["x"], "logo.png", { type: "image/png" });
    mocks.imageData = { file, contentType: "image/png", wasReset: false };
    render(<AccountEditor />);

    const values = { ...mocks.sheet.props.form.getValues(), name: "ACME", image: "companies/c1/accounts/a1/a1.png" };
    await act(async () => {
      await mocks.sheet.props.onSubmit(values);
    });

    expect(mocks.upload).toHaveBeenCalledWith({
      key: "companies/c1/accounts/a1/a1.png",
      contentType: "image/png",
      file,
      isPublic: true,
    });
    expect(mocks.upload.mock.invocationCallOrder[0]).toBeLessThan(mocks.create.mock.invocationCallOrder[0]);
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ image: "companies/c1/accounts/a1/a1.png" }));
  });

  it("does not save when the upload fails", async () => {
    const file = new File(["x"], "logo.png", { type: "image/png" });
    mocks.imageData = { file, contentType: "image/png", wasReset: false };
    mocks.upload.mockRejectedValueOnce(new Error("S3 upload failed: 403"));
    render(<AccountEditor />);

    const values = { ...mocks.sheet.props.form.getValues(), name: "ACME", image: "k" };
    await expect(mocks.sheet.props.onSubmit(values)).rejects.toThrow("S3 upload failed: 403");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("seeds the description emptiness from the record, so an edited description counts as a change", () => {
    const account = {
      id: "a1",
      name: "ACME",
      description: [{ type: "paragraph", content: "Notes" }],
      related: () => undefined,
    } as any;
    render(<AccountEditor account={account} />);

    act(() => {
      mocks.sheet.props.form.setValue("description", [], { shouldDirty: true });
    });

    expect(mocks.sheet.props.isFormDirty()).toBe(true);
  });

  it("re-seeds the description emptiness on reset", () => {
    const account = {
      id: "a1",
      name: "ACME",
      description: [{ type: "paragraph", content: "Notes" }],
      related: () => undefined,
    } as any;
    render(<AccountEditor account={account} />);

    act(() => {
      mocks.sheet.props.form.reset(mocks.sheet.props.onReset());
      mocks.sheet.props.form.setValue("description", [], { shouldDirty: true });
    });

    expect(mocks.sheet.props.isFormDirty()).toBe(true);
  });

  it("does not count a mount-time change on an empty description as a change", () => {
    const account = { id: "a1", name: "ACME", related: () => undefined } as any;
    render(<AccountEditor account={account} />);

    act(() => {
      mocks.sheet.props.form.setValue("description", [{ type: "paragraph" }], { shouldDirty: true });
    });

    expect(mocks.sheet.props.isFormDirty()).toBe(false);
  });
});
