import { ROUTE_ARGS_METADATA } from "@nestjs/common/constants";
import { RouteParamtypes } from "@nestjs/common/enums/route-paramtypes.enum";

/**
 * Handler name → the named `@Query()` keys it reads, for every handler of a built controller.
 * Test helper: the list routes must read `sort` and, as a fallback for old callers, `orderBy`.
 */
export function queryKeysByHandler(controller: abstract new (...args: any[]) => unknown): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const key of Object.getOwnPropertyNames(controller.prototype)) {
    if (key === "constructor") continue;
    const args: Record<string, { data?: unknown }> = Reflect.getMetadata(ROUTE_ARGS_METADATA, controller, key) ?? {};
    const names = Object.entries(args)
      .filter(([argKey, arg]) => argKey.split(":")[0] === String(RouteParamtypes.QUERY) && typeof arg.data === "string")
      .map(([, arg]) => arg.data as string);
    if (names.length) result[key] = names;
  }
  return result;
}

/** The handlers that read `sort`, each paired with whether it also reads `orderBy`. */
export function listRoutesOrderByFallback(
  controller: abstract new (...args: any[]) => unknown,
): Record<string, boolean> {
  return Object.fromEntries(
    Object.entries(queryKeysByHandler(controller))
      .filter(([, keys]) => keys.includes("sort"))
      .map(([name, keys]) => [name, keys.includes("orderBy")]),
  );
}
