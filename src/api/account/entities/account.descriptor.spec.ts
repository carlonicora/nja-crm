import { describe, expect, it } from "vitest";
import { buildCrmDescriptors } from "../../config/crm.descriptors";

describe("Account descriptor", () => {
  const AccountDescriptor = buildCrmDescriptors({}).account;

  it("no longer stores fiscal_data: tax data lives in the account's InvoiceDetail (spec §9)", () => {
    expect(AccountDescriptor.fields).not.toHaveProperty("fiscal_data");
  });
});
