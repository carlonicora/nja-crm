import { render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const perms = vi.hoisted(() => ({ allowed: new Set<string>() })); // entries "<ModuleName>:<action>"
const tableProps = vi.hoisted(() => ({ current: undefined as any }));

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
// Named stubs record or expose what the tests read; every other component renders its children.
vi.mock("@carlonicora/nextjs-jsonapi/components", () => {
  const Passthrough = (p: { children?: ReactNode }) => <div>{p.children}</div>;
  const stubs: Record<string, unknown> = {
    CommonDeleter: (p: { testId?: string }) => <div data-testid={p.testId ?? "deleter"} />,
    ContentListTable: (p: unknown) => {
      tableProps.current = p;
      return null;
    },
    Button: ({ children, onClick }: { children?: ReactNode; onClick?: () => void }) => (
      <button onClick={onClick}>{children}</button>
    ),
    Dialog: () => null,
  };
  return new Proxy(stubs, {
    get: (target, key) => (key === "then" ? undefined : (target[key as string] ?? Passthrough)),
    has: () => true,
  });
});
vi.mock("@carlonicora/nextjs-jsonapi/client", () => {
  const stubs: Record<string, unknown> = {
    usePageUrlGenerator: () => () => "/x",
    useDataListRetriever: () => ({}),
  };
  return new Proxy(stubs, {
    get: (target, key) => (key === "then" ? undefined : (target[key as string] ?? (() => ({})))),
    has: () => true,
  });
});
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("../account/data/AccountService", () => ({ AccountService: {} }));
vi.mock("../person/data/PersonService", () => ({ PersonService: {} }));
vi.mock("../opportunity/data/OpportunityService", () => ({ OpportunityService: {} }));
vi.mock("../pipeline/data/PipelineService", () => ({ PipelineService: {} }));
vi.mock("../pipeline-stage/data/PipelineStageService", () => ({ PipelineStageService: {} }));
vi.mock("../contact-detail/data/ContactDetailService", () => ({ ContactDetailService: {} }));
vi.mock("../location/data/LocationService", () => ({ LocationService: {} }));

import AccountDeleter from "../account/components/forms/AccountDeleter";
import ContactDetailAdder from "../contact-detail/components/forms/ContactDetailAdder";
import ContactDetailDeleter from "../contact-detail/components/forms/ContactDetailDeleter";
import ContactDetailEditor from "../contact-detail/components/forms/ContactDetailEditor";
import ContactDetailList from "../contact-detail/components/lists/ContactDetailList";
import LocationAdder from "../location/components/forms/LocationAdder";
import LocationDeleter from "../location/components/forms/LocationDeleter";
import LocationEditor from "../location/components/forms/LocationEditor";
import LocationList from "../location/components/lists/LocationList";
import OpportunityDeleter from "../opportunity/components/forms/OpportunityDeleter";
import PersonDeleter from "../person/components/forms/PersonDeleter";
import PipelineDeleter from "../pipeline/components/forms/PipelineDeleter";
import PipelineStageEditor from "../pipeline/components/forms/PipelineStageEditor";

const AnyComponent = <P,>(component: ComponentType<P>) => component as unknown as ComponentType<any>;

describe("nja-crm write controls (ERP-5 PE3)", () => {
  beforeEach(() => {
    perms.allowed = new Set();
    tableProps.current = undefined;
  });

  it("AccountDeleter and OpportunityDeleter pass their e2e test ids", () => {
    perms.allowed = new Set(["Account:delete", "Opportunity:delete"]);

    const account = render(<AccountDeleter account={{ id: "a1" } as any} />);
    expect(screen.getByTestId("account-delete")).toBeInTheDocument();
    account.unmount();

    render(<OpportunityDeleter opportunity={{ id: "o1" } as any} />);
    expect(screen.getByTestId("opportunity-delete")).toBeInTheDocument();
  });

  it.each([
    [AnyComponent(AccountDeleter), "Account", { account: { id: "a1" } }],
    [AnyComponent(PersonDeleter), "Person", { person: { id: "p1" } }],
    [AnyComponent(OpportunityDeleter), "Opportunity", { opportunity: { id: "o1" } }],
    [AnyComponent(PipelineDeleter), "Pipeline", { pipeline: { id: "pl1" } }],
    [AnyComponent(ContactDetailDeleter), "ContactDetail", { contactDetail: { id: "cd1" } }],
    [AnyComponent(LocationDeleter), "Location", { location: { id: "l1" } }],
  ])("%o renders only with delete on %s", (Deleter, module, props) => {
    perms.allowed = new Set([`${module}:read`]);
    const readOnly = render(<Deleter {...props} />);
    expect(readOnly.container).toBeEmptyDOMElement();
    readOnly.unmount();

    perms.allowed = new Set([`${module}:delete`]);
    const { container } = render(<Deleter {...props} />);
    expect(container.firstChild).not.toBeNull();
  });

  it.each([
    [AnyComponent(ContactDetailEditor), "ContactDetail"],
    [AnyComponent(LocationEditor), "Location"],
  ])("the standalone %o create renders nothing without create on %s", (Editor) => {
    const { container } = render(<Editor />);
    expect(container).toBeEmptyDOMElement();
  });

  it("PipelineStageEditor renders nothing without create on PipelineStage", () => {
    const { container } = render(<PipelineStageEditor pipelineId="pl1" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("PipelineStageEditor renders nothing without update when editing", () => {
    perms.allowed = new Set(["PipelineStage:create"]);
    const { container } = render(<PipelineStageEditor pipelineId="pl1" stage={{ id: "s1" } as any} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("ContactDetailAdder on an account needs ContactDetail create and Account create", () => {
    perms.allowed = new Set(["ContactDetail:create"]);
    const first = render(<ContactDetailAdder accountId="a1" onSaved={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "ui.buttons.create" })).toBeNull();
    first.unmount();

    perms.allowed = new Set(["ContactDetail:create", "Account:create"]);
    render(<ContactDetailAdder accountId="a1" onSaved={vi.fn()} />);
    expect(screen.getByRole("button", { name: "ui.buttons.create" })).toBeInTheDocument();
  });

  it("ContactDetailAdder on a person needs Person create too, because the link is a person route", () => {
    perms.allowed = new Set(["ContactDetail:create", "Account:create"]);
    const first = render(<ContactDetailAdder personId="p1" onSaved={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "ui.buttons.create" })).toBeNull();
    first.unmount();

    perms.allowed = new Set(["ContactDetail:create", "Account:create", "Person:create"]);
    render(<ContactDetailAdder personId="p1" onSaved={vi.fn()} />);
    expect(screen.getByRole("button", { name: "ui.buttons.create" })).toBeInTheDocument();
  });

  it("ContactDetailAdder in edit mode needs ContactDetail update", () => {
    perms.allowed = new Set(["ContactDetail:create", "Account:create"]);
    const { container } = render(
      <ContactDetailAdder
        accountId="a1"
        editItem={{ id: "cd1", value: "x" } as any}
        open={true}
        onOpenChange={vi.fn()}
        onSaved={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("LocationAdder needs Location create, and Location update in edit mode", () => {
    const onSaved = vi.fn();
    const none = render(<LocationAdder accountId="a1" onSaved={onSaved} />);
    expect(screen.queryByRole("button", { name: "ui.buttons.create" })).toBeNull();
    none.unmount();

    perms.allowed = new Set(["Location:create"]);
    const create = render(<LocationAdder accountId="a1" onSaved={onSaved} />);
    expect(screen.getByRole("button", { name: "ui.buttons.create" })).toBeInTheDocument();
    create.unmount();

    const { container } = render(
      <LocationAdder
        accountId="a1"
        editItem={{ id: "l1", address: "Via Roma 1" } as any}
        open={true}
        onOpenChange={vi.fn()}
        onSaved={onSaved}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ["ContactDetailList", AnyComponent(ContactDetailList), "ContactDetail"],
    ["LocationList", AnyComponent(LocationList), "Location"],
  ])("%s offers row edit only with update and row delete only with delete", (_name, List, module) => {
    const account = { id: "a1", contactDetails: [], locations: [] } as any;

    perms.allowed = new Set([`${module}:update`]);
    const updateOnly = render(<List account={account} />);
    expect(typeof tableProps.current.context.onEdit).toBe("function");
    expect(tableProps.current.context.onDelete).toBeUndefined();
    updateOnly.unmount();

    perms.allowed = new Set([`${module}:delete`]);
    const deleteOnly = render(<List account={account} />);
    expect(tableProps.current.context.onEdit).toBeUndefined();
    expect(typeof tableProps.current.context.onDelete).toBe("function");
    deleteOnly.unmount();

    perms.allowed = new Set();
    render(<List account={account} />);
    expect(tableProps.current.context.onEdit).toBeUndefined();
    expect(tableProps.current.context.onDelete).toBeUndefined();
  });
});
