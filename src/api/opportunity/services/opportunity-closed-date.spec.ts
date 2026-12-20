import { describe, expect, it } from "vitest";
import { resolveClosedDate, type StageKind } from "./opportunity-closed-date";

const TODAY = "2026-12-19";

const stored = (kind: StageKind, closedDate: string | null = null, updatedAtDate: string | null = "2025-11-03") => ({
  kind,
  closedDate,
  updatedAtDate,
});

describe("resolveClosedDate", () => {
  it("create into a won stage: today", () => {
    expect(resolveClosedDate({ before: null, after: "won", requested: undefined, today: TODAY })).toBe(TODAY);
  });

  it("create into a lost stage with a requested date: the requested date", () => {
    expect(resolveClosedDate({ before: null, after: "lost", requested: "2026-01-05", today: TODAY })).toBe(
      "2026-01-05",
    );
  });

  it("create into an open stage with a requested date: null", () => {
    expect(resolveClosedDate({ before: null, after: "open", requested: "2026-01-05", today: TODAY })).toBeNull();
  });

  it("open → won: today", () => {
    expect(resolveClosedDate({ before: stored("open"), after: "won", requested: undefined, today: TODAY })).toBe(TODAY);
  });

  it("open → lost: today", () => {
    expect(resolveClosedDate({ before: stored("open"), after: "lost", requested: undefined, today: TODAY })).toBe(
      TODAY,
    );
  });

  it("won → lost: today", () => {
    expect(
      resolveClosedDate({ before: stored("won", "2026-02-01"), after: "lost", requested: undefined, today: TODAY }),
    ).toBe(TODAY);
  });

  it("lost → won: today", () => {
    expect(
      resolveClosedDate({ before: stored("lost", "2026-02-01"), after: "won", requested: undefined, today: TODAY }),
    ).toBe(TODAY);
  });

  it("won → open: null", () => {
    expect(
      resolveClosedDate({ before: stored("won", "2026-02-01"), after: "open", requested: undefined, today: TODAY }),
    ).toBeNull();
  });

  it("lost → lost (another lost stage) keeps the stored date", () => {
    expect(
      resolveClosedDate({ before: stored("lost", "2026-02-01"), after: "lost", requested: undefined, today: TODAY }),
    ).toBe("2026-02-01");
  });

  it("won → won with no stored date takes the date of updatedAt", () => {
    expect(
      resolveClosedDate({
        before: stored("won", null, "2025-11-03"),
        after: "won",
        requested: undefined,
        today: TODAY,
      }),
    ).toBe("2025-11-03");
  });

  it("won → won with a requested null keeps the stored date", () => {
    expect(
      resolveClosedDate({ before: stored("won", "2026-02-01"), after: "won", requested: null, today: TODAY }),
    ).toBe("2026-02-01");
  });

  it("won → won with a requested date: the requested date", () => {
    expect(
      resolveClosedDate({ before: stored("won", "2026-02-01"), after: "won", requested: "2026-03-01", today: TODAY }),
    ).toBe("2026-03-01");
  });
});
