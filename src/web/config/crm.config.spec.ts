import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configureCrm, getCrmConfig, type CrmWebConfig } from "./crm.config";
import { configureCrmUi, getCrmUiConfig } from "./crm.ui.config";

const config = (): CrmWebConfig => ({ currencies: { options: ["EUR"], labels: { EUR: "Euro" } } });

describe("crm web config", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-crm.config") as unknown as string, undefined);
    vi.stubGlobal(Symbol.for("nja-crm.ui") as unknown as string, undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("getCrmConfig throws before configureCrm is called", () => {
    expect(() => getCrmConfig()).toThrow("nja-crm: configureCrm() was not called");
  });

  it("getCrmConfig returns the configured object", () => {
    const value = config();
    configureCrm(value);
    expect(getCrmConfig()).toBe(value);
    expect((globalThis as unknown as Record<symbol, unknown>)[Symbol.for("nja-crm.config")]).toBe(value);
  });

  it("getCrmUiConfig throws before configureCrmUi is called", () => {
    expect(() => getCrmUiConfig()).toThrow("nja-crm: configureCrmUi() was not called");
  });

  it("getCrmUiConfig returns the configured object", () => {
    const value = {
      helpers: {
        revalidatePaths: async () => undefined,
        FavouriteToggle: () => null,
        formatCurrency: () => "",
        parseCurrencyInput: () => 0,
        centsToInputValue: () => "",
      },
    };
    configureCrmUi(value);
    expect(getCrmUiConfig()).toBe(value);
  });
});
