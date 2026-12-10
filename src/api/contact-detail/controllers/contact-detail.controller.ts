import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
import { assertBodiesTyped, decorateClass, decorateRoutes, setParamType } from "../../common/decorate";
import type { CrmWriteBody, CrmWriteDtos } from "../../common/dtos";
import { addToOneRoutes } from "../../common/to-one.routes";
import type { CrmModuleConfig, CrmRouteKind } from "../../config/crm.config";
import type { CrmDescriptors } from "../../config/crm.descriptors";
import { contactDetailMeta } from "../entities/contact-detail.meta";
import { ContactDetailService } from "../services/contact-detail.service";

/** Handler name → route kind, for every fixed handler of the contact detail controller. */
export const CONTACT_DETAIL_ROUTE_KINDS: Record<string, CrmRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
};

/**
 * Builds the contact detail controller for one configuration: today's routes, one add and one remove
 * route per configured to-one link, and the app's decorators. Built inside `CrmModule.forRoot`.
 */
export function buildContactDetailController(
  config: CrmModuleConfig,
  descriptors: CrmDescriptors,
  dtos: CrmWriteDtos,
): Type<unknown> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class ContactDetailController {
    private readonly crud = createCrudHandlers(() => this.contactDetailService);
    private readonly relationships = createRelationshipHandlers(() => this.contactDetailService);

    constructor(
      private readonly contactDetailService: ContactDetailService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(contactDetailMeta.endpoint)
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

    @Get(`${contactDetailMeta.endpoint}/:contactDetailId`)
    @Audit(contactDetailMeta, "contactDetailId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("contactDetailId") contactDetailId: string,
    ) {
      return this.crud.findById(reply, contactDetailId);
    }

    @Post(contactDetailMeta.endpoint)
    @CacheInvalidate(contactDetailMeta)
    async create(@Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.create(reply, body);
    }

    @Put(`${contactDetailMeta.endpoint}/:contactDetailId`)
    @ValidateId("contactDetailId")
    @CacheInvalidate(contactDetailMeta, "contactDetailId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.update(reply, body);
    }

    @Delete(`${contactDetailMeta.endpoint}/:contactDetailId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(contactDetailMeta, "contactDetailId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("contactDetailId") contactDetailId: string,
    ) {
      return this.crud.delete(reply, contactDetailId);
    }
  }

  setParamType(ContactDetailController, "create", 1, dtos.Post);
  setParamType(ContactDetailController, "update", 2, dtos.Put);

  const generated = addToOneRoutes(ContactDetailController, {
    meta: contactDetailMeta,
    idParam: "contactDetailId",
    dtoName: "ContactDetail",
    entries: config.relationships?.contactDetail,
    serviceProperty: "contactDetailService",
  });

  assertBodiesTyped(ContactDetailController);

  decorateRoutes(
    ContactDetailController,
    { ...CONTACT_DETAIL_ROUTE_KINDS, ...Object.fromEntries(generated.map((route) => [route.name, route.kind])) },
    config.decorators?.contactDetail,
  );

  return decorateClass(ContactDetailController, config.decorators?.contactDetail?.controller ?? []);
}
