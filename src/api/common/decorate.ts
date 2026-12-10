/**
 * Helpers that apply decorators in code, for the controller classes `CrmModule.forRoot` builds.
 */
import { ROUTE_ARGS_METADATA } from "@nestjs/common/constants";
import { RouteParamtypes } from "@nestjs/common/enums/route-paramtypes.enum";
import type { CrmControllerDecorators, CrmRouteKind } from "../config/crm.config";

/** Any class constructor: a controller class or a DTO class built at runtime. */
export type AnyClass = abstract new (...args: any[]) => unknown;

/**
 * Applies method decorators to `target.prototype[key]` one at a time, in the given order, so a
 * wrapper decorator (`@CacheInvalidate`, `@Audit`, …) sees the metadata written before it and
 * copies it onto its wrapper.
 */
export function decorateMethod(target: AnyClass, key: string, decorators: MethodDecorator[]): void {
  for (const decorator of decorators) {
    const descriptor = Object.getOwnPropertyDescriptor(target.prototype, key)!;
    const result = decorator(target.prototype, key, descriptor);
    if (result) Object.defineProperty(target.prototype, key, result);
  }
}

/**
 * Gives every handler named in `kinds` the app's route decorators for its route kind.
 */
export function decorateRoutes<C>(
  target: abstract new (...args: any[]) => C,
  kinds: Record<string, CrmRouteKind>,
  decorators: CrmControllerDecorators | undefined,
): void {
  for (const [method, kind] of Object.entries<CrmRouteKind>(kinds))
    decorateMethod(target, method, decorators?.routes?.[kind] ?? []);
}

/** Applies class decorators in the given order; a decorator that returns a class replaces the target. */
export function decorateClass<T extends AnyClass>(target: T, decorators: ClassDecorator[]): T {
  let current = target;
  for (const decorator of decorators) current = (decorator(current) as unknown as T | undefined) ?? current;
  return current;
}

/**
 * Sets the declared type of one handler parameter, so the global `ValidationPipe`
 * (`whitelist: true, transform: true`) validates the body against a class built at runtime.
 * A missing type fails at boot: a route whose body has no DTO would accept anything.
 */
export function setParamType(target: AnyClass, key: string, index: number, type: AnyClass | undefined): void {
  if (!type) throw new Error(`nja-crm: ${target.name}.${key} has no DTO for its @Body() parameter`);
  // The global ValidationPipe validates only the parameter Nest knows as the body. A type set on any
  // other index would leave the body unvalidated without a sign, so a wrong index fails at boot.
  if (!bodyIndexes(target, key).includes(index))
    throw new Error(`nja-crm: ${target.name}.${key} has no @Body() parameter at index ${index}`);
  const types = [...(Reflect.getMetadata("design:paramtypes", target.prototype, key) ?? [])];
  types[index] = type;
  Reflect.defineMetadata("design:paramtypes", types, target.prototype, key);
}

/** Indexes of the `@Body()` parameters of one handler, from the route-args metadata Nest reads. */
function bodyIndexes(target: AnyClass, key: string): number[] {
  const args: Record<string, { index: number }> = Reflect.getMetadata(ROUTE_ARGS_METADATA, target, key) ?? {};
  return Object.entries(args)
    .filter(([argKey]) => argKey.split(":")[0] === String(RouteParamtypes.BODY))
    .map(([, arg]) => arg.index);
}

/**
 * Throws when any handler of `target` has a `@Body()` parameter whose declared type is still
 * `Object` (or missing): the global ValidationPipe skips validation for that type, so the body
 * would reach the service unchecked. Call it after every `setParamType` and generated route.
 */
export function assertBodiesTyped(target: AnyClass): void {
  for (const key of Object.getOwnPropertyNames(target.prototype)) {
    if (key === "constructor") continue;
    const types: unknown[] = Reflect.getMetadata("design:paramtypes", target.prototype, key) ?? [];
    for (const index of bodyIndexes(target, key)) {
      const type = types[index];
      if (!type || type === Object)
        throw new Error(`nja-crm: ${target.name}.${key} has an untyped @Body() parameter at index ${index}`);
    }
  }
}
