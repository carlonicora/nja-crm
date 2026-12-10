import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/components", () => {
  const field = ({ id }: { id: string }) => <div data-testid={`field-${id}`} />;
  return {
    Button: ({ children }: any) => <button>{children}</button>,
    FileInput: ({ children }: any) => <div>{children}</div>,
    FileUploader: ({ children }: any) => <div>{children}</div>,
    FormBlockNote: field,
    FormInput: field,
    FormPlaceAutocomplete: field,
    FormSelect: field,
  };
});
vi.mock("./AccountTypesField", () => ({
  default: ({ id }: { id: string }) => <div data-testid={`field-${id}`} />,
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("next/image", () => ({ default: () => null }));

import { configureCrm } from "../../../config/crm.config";
import { configureCrmUi, type CrmFormSectionProps, type CrmUiConfig } from "../../../config/crm.ui.config";
import AccountFormContent from "./AccountFormContent";

const helpers: CrmUiConfig["helpers"] = {
  revalidatePaths: async () => undefined,
  FavouriteToggle: () => null,
  formatCurrency: () => "",
  parseCurrencyInput: () => 0,
  centsToInputValue: () => "",
};

const form = { getValues: vi.fn(), setValue: vi.fn(), watch: vi.fn(() => undefined) };

describe("AccountFormContent configured form sections", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
    configureCrm({ currencies: { options: ["EUR"], labels: { EUR: "Euro" } } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders a configured section once, with the form, after the currency field", () => {
    const received: CrmFormSectionProps[] = [];
    const Section = (props: CrmFormSectionProps) => {
      received.push(props);
      return <div data-testid="configured-section" />;
    };
    configureCrmUi({ helpers, account: { formSections: [Section] } });
    const account = { id: "a1" } as any;

    render(<AccountFormContent form={form} fieldPrefix="account." account={account} />);

    const sections = screen.getAllByTestId("configured-section");
    expect(sections).toHaveLength(1);
    expect(received.at(-1)).toEqual({ form, record: account, fieldPrefix: "account." });

    const currency = screen.getByTestId("field-account.base_currency");
    const website = screen.getByTestId("field-account.website");
    expect(currency.compareDocumentPosition(sections[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(sections[0].compareDocumentPosition(website) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("renders nothing there without formSections", () => {
    configureCrmUi({ helpers });

    render(<AccountFormContent form={form} />);

    expect(screen.queryByTestId("configured-section")).toBeNull();
    expect(screen.getByTestId("field-base_currency")).toBeTruthy();
  });

  it("renders the account types through the account-types field and the section titles as small semibold h3s", () => {
    configureCrmUi({ helpers });

    const { container } = render(<AccountFormContent form={form} fieldPrefix="account." />);

    expect(screen.getByTestId("field-account.account_types")).toBeTruthy();
    const headings = Array.from(container.querySelectorAll("h3"));
    expect(headings.map((h) => h.textContent)).toEqual([
      "features.account.sections.contact_details",
      "features.account.sections.additional_information",
    ]);
    expect(headings.map((h) => h.className)).toEqual(["mt-4 text-sm font-semibold", "mt-4 text-sm font-semibold"]);
  });
});
