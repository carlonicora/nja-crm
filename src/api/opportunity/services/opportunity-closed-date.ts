/**
 * An opportunity's close date on every create, put and patch (ERP-17 spec §4.2, C20, C29, C30).
 *
 * - In an open stage the close date is always empty, whatever the request sends.
 * - A non-null requested date wins in a won or lost stage. An explicit null counts as not sent.
 * - Created in a closed stage, entering one from an open stage, or moving between won and lost:
 *   today (the UTC date, C4).
 * - Any other write that leaves it in the same closed kind keeps the stored date; when none is
 *   stored (closed before release), the date of its `updatedAt` before the write.
 *
 * A stage flagged both won and lost is "won" (C29); the caller resolves the kind.
 */
export type StageKind = "won" | "lost" | "open";

export function resolveClosedDate(params: {
  before: { kind: StageKind; closedDate: string | null; updatedAtDate: string | null } | null;
  after: StageKind;
  requested: string | null | undefined;
  today: string;
}): string | null {
  const { before, after, requested, today } = params;
  if (after === "open") return null;
  if (typeof requested === "string") return requested;
  if (before === null || before.kind === "open" || before.kind !== after) return today;
  return before.closedDate ?? before.updatedAtDate;
}
