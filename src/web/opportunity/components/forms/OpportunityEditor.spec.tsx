import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sheet: { props: undefined as any },
  create: vi.fn(),
  update: vi.fn(),
  findOne: vi.fn(),
}));

vi.mock("../../data/OpportunityService", () => ({
  OpportunityService: { create: mocks.create, update: mocks.update, findOne: mocks.findOne },
}));
vi.mock("../../../account/data/AccountService", () => ({ AccountService: { create: vi.fn() } }));
vi.mock("../../../person/data/PersonService", () => ({ PersonService: { create: vi.fn() } }));
vi.mock("../../../account/components/forms/AccountFormContent", () => ({ default: () => null }));
vi.mock("../../../account/components/details/AccountSummaryCard", () => ({ AccountSummaryCard: () => null }));
vi.mock("../../../account/components/forms/AccountSelector", () => ({
  default: () => <div data-testid="account-selector" />,
}));
vi.mock("../../../person/components/forms/PersonFormContent", () => ({ default: () => null }));
vi.mock("./OpportunityPersonSelector", () => ({ default: () => <div data-testid="person-selector" /> }));
vi.mock("../../../pipeline/components/forms/PipelineSelector", () => ({
  default: ({ onChange }: any) => (
    <div data-testid="pipeline-selector">
      <button type="button" data-testid="pick-pipeline-1" onClick={() => onChange({ id: "pl1", name: "P1" })} />
      <button type="button" data-testid="pick-pipeline-2" onClick={() => onChange({ id: "pl2", name: "P2" })} />
    </div>
  ),
}));
// Like the real selector, the stand-in loads its stage list once, for the pipeline it mounted with.
vi.mock("../../../pipeline-stage/components/forms/PipelineStageSelector", async () => {
  const { useState } = await import("react");
  return {
    default: function PipelineStageSelectorStandIn({ pipelineId }: any) {
      const [listPipelineId] = useState(pipelineId);
      return (
        <div data-testid="pipeline-stage-selector">
          <span data-testid="stage-list-pipeline">{listPipelineId}</span>
        </div>
      );
    },
  };
});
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
// EditorSheet is replaced by a stub that records its props, so a test can drive onBeforeSubmit,
// onSubmit, isFormDirty and onReset the way the library sheet does.
vi.mock("@carlonicora/nextjs-jsonapi/components", () => {
  const field = (p: any) => <div data-testid={`field-${p.id}`} />;
  return new Proxy(
    {
      EditorSheet: (p: any) => {
        mocks.sheet.props = p;
        return <div>{p.children}</div>;
      },
      Button: (p: { children?: ReactNode }) => <button type="button">{p.children}</button>,
      errorToast: vi.fn(),
      FormBlockNote: field,
      FormDate: field,
      FormInput: field,
      FormSelect: field,
      SectionHeader: (p: { children?: ReactNode }) => <h3>{p.children}</h3>,
      then: undefined,
    },
    { has: () => true },
  );
});
vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@carlonicora/nextjs-jsonapi/core")>();
  return { ...actual, Modules: new Proxy({}, { get: (_t, key) => ({ name: String(key) }) }) };
});

import { configureCrmUi, type CrmUiConfig } from "../../../config/crm.ui.config";
import OpportunityEditor from "./OpportunityEditor";

const createdId = "11111111-1111-4111-8111-111111111111";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: vi.fn().mockResolvedValue(undefined),
  FavouriteToggle: () => null,
  formatCurrency: (cents: number) => String(cents),
  parseCurrencyInput: (input: string) => Number(input),
  centsToInputValue: (cents: number) => String(cents),
};

const section = {
  afterSource: <div data-testid="s1" />,
  afterNotes: <div data-testid="s2" />,
  isDirty: false,
  validate: vi.fn(),
  save: vi.fn(),
  reset: vi.fn(),
};

/** What the library sheet does on submit: onBeforeSubmit first, onSubmit only when it allows it. */
async function submit() {
  const props = mocks.sheet.props;
  const values = {
    ...props.form.getValues(),
    account: { id: "a1", name: "ACME" },
    pipelineStage: { id: "s1", name: "Qualification" },
  };
  return act(async () => {
    if (props.onBeforeSubmit && !(await props.onBeforeSubmit(values))) return;
    await props.onSubmit(values);
  });
}

/** What the library sheet does when it closes: form.reset(onReset()), then the caller's onClose. */
function closeSheet() {
  act(() => {
    const props = mocks.sheet.props;
    props.form.reset(props.onReset());
    props.onClose?.();
  });
}

/** What the library sheet does when an edit sheet opens: it re-seeds the form from onReset(). */
function openEditSheet() {
  act(() => {
    const props = mocks.sheet.props;
    props.form.reset(props.onReset());
  });
}

function before(a: HTMLElement, b: HTMLElement): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe("OpportunityEditor with an editor section", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    configureCrmUi({ helpers, opportunity: { editorSection: { useSection: () => section } } });
    mocks.sheet.props = undefined;
    section.isDirty = false;
    section.validate.mockReset().mockResolvedValue(true);
    section.save.mockReset().mockResolvedValue(undefined);
    section.reset.mockReset();
    mocks.create.mockReset().mockResolvedValue({ id: createdId, name: "OPP-1" });
    mocks.update.mockReset().mockResolvedValue({ id: createdId, name: "OPP-1" });
    mocks.findOne.mockReset().mockResolvedValue({ id: createdId, name: "OPP-1" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the section's two places in today's order", () => {
    render(<OpportunityEditor />);

    const s1 = screen.getByTestId("s1");
    const s2 = screen.getByTestId("s2");
    expect(before(screen.getByTestId("field-source"), s1)).toBe(true);
    expect(before(s1, screen.getByTestId("pipeline-selector"))).toBe(true);
    expect(before(screen.getByTestId("field-notes"), s2)).toBe(true);
    expect(before(s2, screen.getByTestId("field-value"))).toBe(true);
  });

  it("saves the opportunity, then the section with its id", async () => {
    render(<OpportunityEditor />);

    await submit();

    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(section.save).toHaveBeenCalledWith(createdId);
    expect(mocks.create.mock.invocationCallOrder[0]).toBeLessThan(section.save.mock.invocationCallOrder[0]);
    expect(mocks.findOne).toHaveBeenCalledWith({ id: createdId });
  });

  it("saves nothing when the section is invalid", async () => {
    section.validate.mockResolvedValueOnce(false);
    render(<OpportunityEditor />);

    await submit();

    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(section.save).not.toHaveBeenCalled();
  });

  it("a retry after the section's save failed updates the saved opportunity", async () => {
    section.save.mockRejectedValueOnce(new Error("boom"));
    render(<OpportunityEditor />);

    await submit().catch(() => undefined);
    await submit();

    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ id: createdId, name: "OPP-1" }));
    expect(section.save).toHaveBeenLastCalledWith(createdId);
  });

  it("a retry after the reload failed updates the saved opportunity and saves the section again", async () => {
    mocks.findOne.mockRejectedValueOnce(new Error("reload failed"));
    render(<OpportunityEditor />);

    await submit().catch(() => undefined);
    await submit();

    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ id: createdId }));
    expect(section.save).toHaveBeenCalledTimes(2);
  });

  it("closing after the section's save failed discards the draft: reopening creates a new opportunity", async () => {
    section.save.mockRejectedValueOnce(new Error("boom"));
    render(<OpportunityEditor />);

    await submit().catch(() => undefined);
    closeSheet();

    expect(mocks.sheet.props.form.getValues("id")).not.toBe(createdId);
    expect(section.reset).toHaveBeenCalledTimes(1);

    const secondId = "22222222-2222-4222-8222-222222222222";
    mocks.create.mockResolvedValueOnce({ id: secondId, name: "OPP-2" });
    mocks.findOne.mockResolvedValueOnce({ id: secondId, name: "OPP-2" });
    await submit();

    expect(mocks.create).toHaveBeenCalledTimes(2);
    expect(mocks.create.mock.calls[1][0].id).not.toBe(createdId);
    expect(mocks.create.mock.calls[1][0].name).toBeUndefined();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(section.save).toHaveBeenLastCalledWith(secondId);
  });

  it("closing after the section's save failed, then editing another opportunity, updates that opportunity", async () => {
    section.save.mockRejectedValueOnce(new Error("boom"));
    const { rerender } = render(<OpportunityEditor />);

    await submit().catch(() => undefined);
    closeSheet();

    const otherId = "33333333-3333-4333-8333-333333333333";
    mocks.update.mockResolvedValueOnce({ id: otherId, name: "OPP-9" });
    mocks.findOne.mockResolvedValueOnce({ id: otherId, name: "OPP-9" });
    rerender(<OpportunityEditor opportunity={{ id: otherId, name: "OPP-9" } as any} />);
    openEditSheet();

    expect(mocks.sheet.props.form.getValues("id")).toBe(otherId);
    await submit();

    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ id: otherId, name: "OPP-9" }));
    expect(section.save).toHaveBeenLastCalledWith(otherId);
  });

  it("switching to another opportunity without a close never rebinds the form to the failed create", async () => {
    section.save.mockRejectedValueOnce(new Error("boom"));
    const { rerender } = render(<OpportunityEditor />);

    await submit().catch(() => undefined);

    const otherId = "33333333-3333-4333-8333-333333333333";
    rerender(<OpportunityEditor opportunity={{ id: otherId, name: "OPP-9" } as any} />);
    openEditSheet();

    expect(mocks.sheet.props.form.getValues("id")).toBe(otherId);
  });

  it("closing after a full save starts a new opportunity on reopen", async () => {
    render(<OpportunityEditor />);

    await submit();
    closeSheet();
    expect(mocks.sheet.props.form.getValues("id")).not.toBe(createdId);
    expect(section.reset).toHaveBeenCalledTimes(1);

    mocks.create.mockResolvedValueOnce({ id: "22222222-2222-4222-8222-222222222222", name: "OPP-2" });
    await submit();

    expect(mocks.create).toHaveBeenCalledTimes(2);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("an emptied value is sent as null, so the stored value is cleared", async () => {
    const id = "44444444-4444-4444-8444-444444444444";
    render(<OpportunityEditor opportunity={{ id, name: "OPP-4", value: 1200 } as any} />);
    openEditSheet();
    expect(mocks.sheet.props.form.getValues("value")).toBe("1200");
    act(() => mocks.sheet.props.form.setValue("value", "", { shouldDirty: true }));

    await submit();

    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ id, value: null }));
  });

  it("a typed value is sent as cents", async () => {
    const id = "44444444-4444-4444-8444-444444444444";
    render(<OpportunityEditor opportunity={{ id, name: "OPP-4", value: 1200 } as any} />);
    openEditSheet();
    act(() => mocks.sheet.props.form.setValue("value", "1500", { shouldDirty: true }));

    await submit();

    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ id, value: 1500 }));
  });

  it("calls the caller's onClose when the sheet closes", () => {
    const onClose = vi.fn();
    render(<OpportunityEditor onClose={onClose} />);

    closeSheet();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("seeds the notes emptiness from the record, so edited notes count as a change", () => {
    const withNotes = { id: createdId, name: "OPP-1", notes: [{ type: "paragraph", content: "x" }] } as any;
    render(<OpportunityEditor opportunity={withNotes} />);
    act(() => {
      mocks.sheet.props.form.setValue("notes", [], { shouldDirty: true });
    });
    expect(mocks.sheet.props.isFormDirty()).toBe(true);
  });

  it("does not count a mount-time change on empty notes as a change", () => {
    const withoutNotes = { id: createdId, name: "OPP-1" } as any;
    render(<OpportunityEditor opportunity={withoutNotes} />);
    act(() => {
      mocks.sheet.props.form.setValue("notes", [{ type: "paragraph" }], { shouldDirty: true });
    });
    expect(mocks.sheet.props.isFormDirty()).toBe(false);
  });

  it("is dirty when the section is dirty", () => {
    render(<OpportunityEditor />);
    expect(mocks.sheet.props.isFormDirty()).toBe(false);

    section.isDirty = true;
    render(<OpportunityEditor />);

    expect(mocks.sheet.props.isFormDirty()).toBe(true);
  });

  it("tells the section whether the sheet is open, as the sheet reports it and as a parent drives it", () => {
    const opened: boolean[] = [];
    configureCrmUi({
      helpers,
      opportunity: {
        editorSection: {
          useSection: (context) => {
            opened.push(context.open);
            return section;
          },
        },
      },
    });
    const onDialogOpenChange = vi.fn();
    const { rerender } = render(<OpportunityEditor onDialogOpenChange={onDialogOpenChange} />);
    expect(opened.at(-1)).toBe(false);

    act(() => mocks.sheet.props.onDialogOpenChange(true));
    expect(opened.at(-1)).toBe(true);
    expect(onDialogOpenChange).toHaveBeenLastCalledWith(true);
    act(() => mocks.sheet.props.onDialogOpenChange(false));
    expect(opened.at(-1)).toBe(false);
    expect(onDialogOpenChange).toHaveBeenLastCalledWith(false);

    rerender(<OpportunityEditor dialogOpen={true} />);
    expect(opened.at(-1)).toBe(true);
    rerender(<OpportunityEditor dialogOpen={false} />);
    expect(opened.at(-1)).toBe(false);
  });

  it("resets the section with the form", () => {
    render(<OpportunityEditor />);

    act(() => {
      mocks.sheet.props.onReset();
    });

    expect(section.reset).toHaveBeenCalledTimes(1);
  });
});

describe("OpportunityEditor without an editor section", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    configureCrmUi({ helpers });
    mocks.sheet.props = undefined;
    mocks.create.mockReset().mockResolvedValue({ id: createdId, name: "OPP-1" });
    mocks.update.mockReset();
    mocks.findOne.mockReset().mockResolvedValue({ id: createdId, name: "OPP-1" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("works with no section configured", async () => {
    render(<OpportunityEditor />);

    expect(screen.queryByTestId("s1")).toBeNull();
    expect(screen.queryByTestId("s2")).toBeNull();

    await submit();

    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});

describe("OpportunityEditor: the stage list follows the selected pipeline", () => {
  beforeEach(() => {
    configureCrmUi({ helpers });
  });

  it("another pipeline: the stage selector lists that pipeline's stages, not the previous one's", async () => {
    render(<OpportunityEditor />);
    await act(async () => screen.getByTestId("pick-pipeline-1").click());
    expect(screen.getByTestId("stage-list-pipeline")).toHaveTextContent("pl1");

    await act(async () => screen.getByTestId("pick-pipeline-2").click());

    expect(screen.getByTestId("stage-list-pipeline")).toHaveTextContent("pl2");
  });
});
