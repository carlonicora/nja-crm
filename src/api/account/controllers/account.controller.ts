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
import { contactDetailMeta } from "../../contact-detail/entities/contact-detail.meta";

import { assertBodiesTyped, decorateClass, decorateRoutes, setParamType } from "../../common/decorate";
import type { CrmWriteBody, CrmWriteDtos } from "../../common/dtos";
import { addToOneRoutes } from "../../common/to-one.routes";
import type { CrmModuleConfig, CrmRouteKind } from "../../config/crm.config";
import type { CrmDescriptors } from "../../config/crm.descriptors";
import {
  AccountContactdetailsAddDTO,
  AccountContactdetailsAddSingleDTO,
  AccountContactdetailsRemoveDTO,
} from "../dtos/account.relationship.dto";
import { accountMeta } from "../entities/account.meta";
import { AccountService } from "../services/account.service";

/** Handler name → route kind, for every fixed handler of the account controller. */
export const ACCOUNT_ROUTE_KINDS: Record<string, CrmRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  patch: "update",
  delete: "delete",
  findByContactDetail: "list",
  addContactdetails: "update",
  removeContactdetails: "update",
  addContactDetail: "update",
  removeContactDetail: "update",
};

/**
 * Builds the account controller for one configuration: today's routes, one add and one remove
 * route per configured to-one link, and the app's decorators. Built inside `CrmModule.forRoot`.
 */
export function buildAccountController(
  config: CrmModuleConfig,
  descriptors: CrmDescriptors,
  dtos: CrmWriteDtos,
): Type<unknown> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class AccountController {
    private readonly crud = createCrudHandlers(() => this.accountService);
    private readonly relationships = createRelationshipHandlers(() => this.accountService);

    constructor(
      private readonly accountService: AccountService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(accountMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
      @Query("role") role?: string,
      @Query("orderBy") orderBy?: string,
    ) {
      if (role) {
        const response = await this.accountService.findByRole({
          role,
          fetchAll,
          term: search,
          query,
          sort,
          orderBy,
        });
        return reply.send(response);
      }
      return this.crud.findAll(reply, { query, search, fetchAll, sort, orderBy });
    }

    @Get(`${accountMeta.endpoint}/:accountId`)
    @Audit(accountMeta, "accountId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("accountId") accountId: string,
    ) {
      return this.crud.findById(reply, accountId);
    }

    @Post(accountMeta.endpoint)
    @CacheInvalidate(accountMeta)
    async create(@Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.create(reply, body);
    }

    @Put(`${accountMeta.endpoint}/:accountId`)
    @ValidateId("accountId")
    @CacheInvalidate(accountMeta, "accountId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.update(reply, body);
    }

    @Patch(`${accountMeta.endpoint}/:accountId`)
    @ValidateId("accountId")
    @CacheInvalidate(accountMeta, "accountId")
    async patch(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.patch(reply, body);
    }

    @Delete(`${accountMeta.endpoint}/:accountId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(accountMeta, "accountId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("accountId") accountId: string,
    ) {
      return this.crud.delete(reply, accountId);
    }

    @Get(`${contactDetailMeta.endpoint}/:contactDetailId/${descriptors.account.model.endpoint}`)
    async findByContactDetail(
      @Res() reply: FastifyReply,
      @Param("contactDetailId") contactDetailId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
      @Query("orderBy") orderBy?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: descriptors.account.relationshipKeys.contactDetail,
        id: contactDetailId,
        query,
        search,
        fetchAll,
        sort,
        orderBy,
      });
    }

    // Batch add contactdetails
    @Post(`${accountMeta.endpoint}/:accountId/${contactDetailMeta.endpoint}`)
    @CacheInvalidate(accountMeta, "accountId")
    async addContactdetails(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("accountId") accountId: string,
      @Body() body: AccountContactdetailsAddDTO,
    ) {
      return this.relationships.addToRelationship(
        reply,
        accountId,
        descriptors.account.relationshipKeys.contactDetail,
        body.data,
      );
    }

    // Batch remove contactdetails
    @Delete(`${accountMeta.endpoint}/:accountId/${contactDetailMeta.endpoint}`)
    @CacheInvalidate(accountMeta, "accountId")
    async removeContactdetails(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("accountId") accountId: string,
      @Body() body: AccountContactdetailsRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        accountId,
        descriptors.account.relationshipKeys.contactDetail,
        body.data,
      );
    }

    // Single add contactDetail
    @Post(`${accountMeta.endpoint}/:accountId/${contactDetailMeta.endpoint}/:contactDetailId`)
    @CacheInvalidate(accountMeta, "accountId")
    async addContactDetail(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("accountId") accountId: string,
      @Param("contactDetailId") contactDetailId: string,
      @Body() _body: AccountContactdetailsAddSingleDTO,
    ) {
      const response = await this.accountService.addToRelationshipFromDTO({
        id: accountId,
        relationship: descriptors.account.relationshipKeys.contactDetail,
        data: { id: contactDetailId, type: contactDetailMeta.endpoint },
      });
      reply.send(response);
    }

    // Single remove contactDetail
    @Delete(`${accountMeta.endpoint}/:accountId/${contactDetailMeta.endpoint}/:contactDetailId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(accountMeta, "accountId")
    async removeContactDetail(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("accountId") accountId: string,
      @Param("contactDetailId") contactDetailId: string,
    ) {
      await this.accountService.removeFromRelationshipFromDTO({
        id: accountId,
        relationship: descriptors.account.relationshipKeys.contactDetail,
        data: [{ id: contactDetailId, type: contactDetailMeta.endpoint }],
      });
      reply.send();
    }
  }

  setParamType(AccountController, "create", 1, dtos.Post);
  setParamType(AccountController, "update", 2, dtos.Put);
  setParamType(AccountController, "patch", 2, dtos.Patch);

  const generated = addToOneRoutes(AccountController, {
    meta: accountMeta,
    idParam: "accountId",
    dtoName: "Account",
    entries: config.relationships?.account,
    serviceProperty: "accountService",
  });

  assertBodiesTyped(AccountController);

  decorateRoutes(
    AccountController,
    { ...ACCOUNT_ROUTE_KINDS, ...Object.fromEntries(generated.map((route) => [route.name, route.kind])) },
    config.decorators?.account,
  );

  return decorateClass(AccountController, config.decorators?.account?.controller ?? []);
}
