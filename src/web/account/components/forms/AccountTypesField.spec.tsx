import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: { value?: string }) => (values?.value ? `${key}:${values.value}` : key),
}));

import AccountTypesField from "./AccountTypesField";

let current: ReturnType<typeof useForm<{ account_types: string[] }>> | undefined;

function Harness({ initial }: { initial: string[] }) {
  const form = useForm<{ account_types: string[] }>({ defaultValues: { account_types: initial } });
  current = form;
  // Subscribe to dirtyFields, as the editors' isFormDirty does.
  void form.formState.dirtyFields;
  return <AccountTypesField form={form} id="account_types" />;
}

describe("AccountTypesField", () => {
  it("renders the label as a plain span and each option through a label bound to its checkbox", () => {
    render(<Harness initial={[]} />);

    const fieldLabel = screen.getByText("features.account.fields.account_types.label");
    expect(fieldLabel.tagName).toBe("SPAN");
    expect(fieldLabel.className).toBe("text-sm font-medium");

    const option = screen.getByText("features.account.fields.account_types.value:client");
    expect(option.getAttribute("for")).toBe("account_types_client");
  });

  it("adds and removes a role, marking the field dirty", () => {
    render(<Harness initial={["client"]} />);

    fireEvent.click(screen.getByText("features.account.fields.account_types.value:supplier"));
    expect(current!.getValues("account_types")).toEqual(["client", "supplier"]);
    expect(current!.formState.dirtyFields.account_types).toBeTruthy();

    fireEvent.click(screen.getByText("features.account.fields.account_types.value:client"));
    expect(current!.getValues("account_types")).toEqual(["supplier"]);
  });
});
