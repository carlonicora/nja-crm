/**
 * Turns a legacy `?orderBy=` value (`name`, `name DESC`, `createdAt asc`) into the JSON:API `sort`
 * form (`name`, `-name`, `createdAt`), for a custom list method that orders through `parseSort`.
 * A value in neither form is returned as it is, so `parseSort` refuses it with a 400.
 */
export function legacyOrderByToSort(orderBy?: string): string | undefined {
  const value = orderBy?.trim();
  if (!value) return undefined;
  const match = /^([A-Za-z_][A-Za-z0-9_]*)(?:\s+(asc|desc))?$/i.exec(value);
  if (!match) return value;
  return match[2]?.toLowerCase() === "desc" ? `-${match[1]}` : match[1];
}
