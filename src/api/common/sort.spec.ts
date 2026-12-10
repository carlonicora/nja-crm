import { describe, expect, it } from "vitest";
import { legacyOrderByToSort } from "./sort";

describe("legacyOrderByToSort", () => {
  it("returns undefined without a value", () => {
    expect(legacyOrderByToSort(undefined)).toBeUndefined();
    expect(legacyOrderByToSort("  ")).toBeUndefined();
  });

  it("keeps a bare field as ascending", () => {
    expect(legacyOrderByToSort("name")).toBe("name");
    expect(legacyOrderByToSort("name ASC")).toBe("name");
  });

  it("turns DESC into a leading minus, case aside", () => {
    expect(legacyOrderByToSort("createdAt DESC")).toBe("-createdAt");
    expect(legacyOrderByToSort("createdAt desc")).toBe("-createdAt");
  });

  it("passes any other value through, for parseSort to refuse", () => {
    expect(legacyOrderByToSort("name; DROP")).toBe("name; DROP");
  });
});
