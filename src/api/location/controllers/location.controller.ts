import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  Type,
  UseGuards,
} from "@nestjs/common";
import type { FastifyReply } from "fastify";
import {
  Audit,
  AuditService,
  type AuthenticatedRequest,
  CacheInvalidate,
  CacheService,
  createCrudHandlers,
  createRelationshipHandlers,
  JwtAuthGuard,
  ValidateId,
} from "@carlonicora/nestjs-neo4jsonapi";
import { accountMeta } from "../../account/entities/account.meta";
import { personMeta } from "../../person/entities/person.meta";

import { assertBodiesTyped, decorateClass, decorateRoutes, setParamType } from "../../common/decorate";
import type { CrmWriteBody, CrmWriteDtos } from "../../common/dtos";
import { addToOneRoutes } from "../../common/to-one.routes";
import type { CrmModuleConfig, CrmRouteKind } from "../../config/crm.config";
import type { CrmDescriptors } from "../../config/crm.descriptors";
import { locationMeta } from "../entities/location.meta";
import { LocationService } from "../services/location.service";

/** Handler name → route kind, for every fixed handler of the location controller. */
export const LOCATION_ROUTE_KINDS: Record<string, CrmRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  patch: "update",
  delete: "delete",
  findByAccount: "list",
  findByPerson: "list",
};

/**
 * Builds the location controller for one configuration: today's routes, one add and one remove
 * route per configured to-one link, and the app's decorators. Built inside `CrmModule.forRoot`.
 */
export function buildLocationController(
  config: CrmModuleConfig,
  descriptors: CrmDescriptors,
  dtos: CrmWriteDtos,
): Type<unknown> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class LocationController {
    private readonly crud = createCrudHandlers(() => this.locationService);
    private readonly relationships = createRelationshipHandlers(() => this.locationService);

    constructor(
      private readonly locationService: LocationService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(locationMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
      @Query("orderBy") orderBy?: string,
    ) {
      return this.crud.findAll(reply, { query, search, fetchAll, sort, orderBy });
    }

    @Get(`${locationMeta.endpoint}/:locationId`)
    @Audit(locationMeta, "locationId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("locationId") locationId: string,
    ) {
      return this.crud.findById(reply, locationId);
    }

    @Post(locationMeta.endpoint)
    @CacheInvalidate(locationMeta)
    async create(@Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.create(reply, body);
    }

    @Put(`${locationMeta.endpoint}/:locationId`)
    @ValidateId("locationId")
    @CacheInvalidate(locationMeta, "locationId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.update(reply, body);
    }

    @Patch(`${locationMeta.endpoint}/:locationId`)
    @ValidateId("locationId")
    @CacheInvalidate(locationMeta, "locationId")
    async patch(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.patch(reply, body);
    }

    @Delete(`${locationMeta.endpoint}/:locationId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(locationMeta, "locationId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("locationId") locationId: string,
    ) {
      return this.crud.delete(reply, locationId);
    }

    @Get(`${accountMeta.endpoint}/:accountId/${descriptors.location.model.endpoint}`)
    async findByAccount(
      @Res() reply: FastifyReply,
      @Param("accountId") accountId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
      @Query("orderBy") orderBy?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: descriptors.location.relationshipKeys.account,
        id: accountId,
        query,
        search,
        fetchAll,
        sort,
        orderBy,
      });
    }

    @Get(`${personMeta.endpoint}/:personId/${descriptors.location.model.endpoint}`)
    async findByPerson(
      @Res() reply: FastifyReply,
      @Param("personId") personId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
      @Query("orderBy") orderBy?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: descriptors.location.relationshipKeys.person,
        id: personId,
        query,
        search,
        fetchAll,
        sort,
        orderBy,
      });
    }
  }

  setParamType(LocationController, "create", 1, dtos.Post);
  setParamType(LocationController, "update", 2, dtos.Put);
  setParamType(LocationController, "patch", 2, dtos.Patch);

  const generated = addToOneRoutes(LocationController, {
    meta: locationMeta,
    idParam: "locationId",
    dtoName: "Location",
    entries: config.relationships?.location,
    serviceProperty: "locationService",
  });

  assertBodiesTyped(LocationController);

  decorateRoutes(
    LocationController,
    { ...LOCATION_ROUTE_KINDS, ...Object.fromEntries(generated.map((route) => [route.name, route.kind])) },
    config.decorators?.location,
  );

  return decorateClass(LocationController, config.decorators?.location?.controller ?? []);
}
