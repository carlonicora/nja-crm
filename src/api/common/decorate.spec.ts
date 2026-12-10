import "reflect-metadata";
import { Body, Param } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { assertBodiesTyped, setParamType } from "./decorate";

class BodyDto {}

function controllerWithBodyAt(index: number) {
  class TestController {
    handle(..._args: unknown[]): void {}
  }
  if (index !== 0) Param("id")(TestController.prototype, "handle", 0);
  Body()(TestController.prototype, "handle", index);
  Reflect.defineMetadata("design:paramtypes", [Object, Object, Object], TestController.prototype, "handle");
  return TestController;
}

describe("setParamType", () => {
  it("sets the type of the @Body() parameter", () => {
    const controller = controllerWithBodyAt(1);
    setParamType(controller, "handle", 1, BodyDto);
    expect(Reflect.getMetadata("design:paramtypes", controller.prototype, "handle")[1]).toBe(BodyDto);
  });

  it("refuses an index that is not the @Body() parameter, so the body is never left unvalidated", () => {
    const controller = controllerWithBodyAt(1);
    expect(() => setParamType(controller, "handle", 0, BodyDto)).toThrow(
      "nja-crm: TestController.handle has no @Body() parameter at index 0",
    );
    expect(Reflect.getMetadata("design:paramtypes", controller.prototype, "handle")[0]).toBe(Object);
  });
});

describe("setParamType without a type", () => {
  it("fails at boot instead of leaving the body unvalidated", () => {
    const controller = controllerWithBodyAt(1);
    expect(() => setParamType(controller, "handle", 1, undefined)).toThrow(
      "nja-crm: TestController.handle has no DTO for its @Body() parameter",
    );
  });
});

describe("assertBodiesTyped", () => {
  it("throws while a @Body() parameter is still typed Object", () => {
    const controller = controllerWithBodyAt(1);
    expect(() => assertBodiesTyped(controller)).toThrow(
      "nja-crm: TestController.handle has an untyped @Body() parameter at index 1",
    );
  });

  it("throws when a @Body() parameter has no reflected type at all", () => {
    class Bare {
      handle(..._args: unknown[]): void {}
    }
    Body()(Bare.prototype, "handle", 0);
    expect(() => assertBodiesTyped(Bare)).toThrow("nja-crm: Bare.handle has an untyped @Body() parameter at index 0");
  });

  it("passes once every @Body() parameter has a DTO class", () => {
    const controller = controllerWithBodyAt(1);
    setParamType(controller, "handle", 1, BodyDto);
    expect(() => assertBodiesTyped(controller)).not.toThrow();
  });

  it("ignores handlers without a @Body() parameter", () => {
    class NoBody {
      handle(..._args: unknown[]): void {}
    }
    Param("id")(NoBody.prototype, "handle", 0);
    Reflect.defineMetadata("design:paramtypes", [Object], NoBody.prototype, "handle");
    expect(() => assertBodiesTyped(NoBody)).not.toThrow();
  });
});
