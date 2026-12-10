import { CacheInvalidate, type DataMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { Body, Delete, HttpCode, HttpStatus, Param, Post, Req, Res } from "@nestjs/common";
import type { FastifyReply } from "fastify";
import type { CrmRelationshipConfig, CrmRouteKind } from "../config/crm.config";
import { type AnyClass, decorateMethod, setParamType } from "./decorate";
import { buildAddSingleDto } from "./dtos";

/** Position of `@Body()` in the generated add handler. */
const BODY_INDEX = 3;
// The request, last: @CacheInvalidate with an id param needs the handler to receive it.
const ADD_REQUEST_INDEX = 4;
const REMOVE_REQUEST_INDEX = 3;

interface ToOneService {
  addToRelationshipFromDTO(params: {
    id: string;
    relationship: string;
    data: { id: string; type: string };
  }): Promise<unknown>;
  removeToOneRelationship(params: { id: string; key: string; linkedId: string }): Promise<void>;
}

function defineHandler(controller: AnyClass, name: string, handler: (...args: any[]) => Promise<void>): void {
  Object.defineProperty(controller.prototype, name, {
    value: handler,
    writable: true,
    configurable: true,
    enumerable: false,
  });
}

/**
 * Adds to `controller`, for each configured entry with cardinality "one" and not readOnly:
 *   POST <entity endpoint>/:<idParam>/<linked endpoint>/:<linked nodeName>Id → service.addToRelationshipFromDTO, reply.send(response)
 *   DELETE (same path), @HttpCode(204)                                       → service.removeToOneRelationship (404 for a missing source; that linked record's edge only), reply.send()
 * Handler names: add_<key>, remove_<key>. Route kind of both: "update". Both @CacheInvalidate(meta, idParam); no @Audit.
 * Shape of references/backend/05-controllers.md § "Relationship Endpoint with Edge Properties".
 */
export function addToOneRoutes(
  controller: AnyClass,
  params: {
    meta: DataMeta;
    idParam: string;
    dtoName: string;
    entries: CrmRelationshipConfig[] | undefined;
    serviceProperty: string;
  },
): Array<{ name: string; kind: CrmRouteKind }> {
  const added: Array<{ name: string; kind: CrmRouteKind }> = [];
  const service = (self: unknown): ToOneService => (self as Record<string, ToOneService>)[params.serviceProperty];

  for (const entry of params.entries ?? []) {
    if (entry.cardinality !== "one" || entry.readOnly) continue;

    const linkedParam = `${entry.model.nodeName}Id`;
    const path = `${params.meta.endpoint}/:${params.idParam}/${entry.model.endpoint}/:${linkedParam}`;
    const suffix = entry.key.charAt(0).toUpperCase() + entry.key.slice(1);

    // Single add
    const add = `add_${entry.key}`;
    defineHandler(controller, add, async function (this: unknown, reply: FastifyReply, id: string, linkedId: string) {
      const response = await service(this).addToRelationshipFromDTO({
        id,
        relationship: entry.key,
        data: { id: linkedId, type: entry.model.endpoint },
      });
      reply.send(response);
    });
    Res()(controller.prototype, add, 0);
    Param(params.idParam)(controller.prototype, add, 1);
    Param(linkedParam)(controller.prototype, add, 2);
    Body()(controller.prototype, add, BODY_INDEX);
    Req()(controller.prototype, add, ADD_REQUEST_INDEX);
    Reflect.defineMetadata("design:paramtypes", [Object, String, String, Object, Object], controller.prototype, add);
    setParamType(
      controller,
      add,
      BODY_INDEX,
      buildAddSingleDto(entry.model.endpoint, `${params.dtoName}${suffix}AddSingle`),
    );
    decorateMethod(controller, add, [Post(path), CacheInvalidate(params.meta, params.idParam)]);
    added.push({ name: add, kind: "update" });

    // Single remove
    const remove = `remove_${entry.key}`;
    defineHandler(
      controller,
      remove,
      async function (this: unknown, reply: FastifyReply, id: string, linkedId: string) {
        await service(this).removeToOneRelationship({ id, key: entry.key, linkedId });
        reply.send();
      },
    );
    Res()(controller.prototype, remove, 0);
    Param(params.idParam)(controller.prototype, remove, 1);
    Param(linkedParam)(controller.prototype, remove, 2);
    Req()(controller.prototype, remove, REMOVE_REQUEST_INDEX);
    Reflect.defineMetadata("design:paramtypes", [Object, String, String, Object], controller.prototype, remove);
    decorateMethod(controller, remove, [
      Delete(path),
      HttpCode(HttpStatus.NO_CONTENT),
      CacheInvalidate(params.meta, params.idParam),
    ]);
    added.push({ name: remove, kind: "update" });
  }

  return added;
}
