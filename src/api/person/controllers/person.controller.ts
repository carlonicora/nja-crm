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
import { contactDetailMeta } from "../../contact-detail/entities/contact-detail.meta";

import { PersonPatchImageDTO } from "../dtos/person.patch.image.dto";
import {
  PersonContactdetailsAddDTO,
  PersonContactdetailsAddSingleDTO,
  PersonContactdetailsRemoveDTO,
} from "../dtos/person.relationship.dto";
import { assertBodiesTyped, decorateClass, decorateRoutes, setParamType } from "../../common/decorate";
import type { CrmWriteBody, CrmWriteDtos } from "../../common/dtos";
import { addToOneRoutes } from "../../common/to-one.routes";
import type { CrmModuleConfig, CrmRouteKind } from "../../config/crm.config";
import type { CrmDescriptors } from "../../config/crm.descriptors";
import { personMeta } from "../entities/person.meta";
import { PersonService } from "../services/person.service";

/** Handler name → route kind, for every fixed handler of the person controller. */
export const PERSON_ROUTE_KINDS: Record<string, CrmRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  patch: "update",
  updatePersonImage: "update",
  delete: "delete",
  findByAccount: "list",
  findByContactDetail: "list",
  addContactdetails: "update",
  removeContactdetails: "update",
  addContactDetail: "update",
  removeContactDetail: "update",
};

/**
 * Builds the person controller for one configuration: today's routes, one add and one remove
 * route per configured to-one link, and the app's decorators. Built inside `CrmModule.forRoot`.
 */
export function buildPersonController(
  config: CrmModuleConfig,
  descriptors: CrmDescriptors,
  dtos: CrmWriteDtos,
): Type<unknown> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class PersonController {
    private readonly crud = createCrudHandlers(() => this.personService);
    private readonly relationships = createRelationshipHandlers(() => this.personService);

    constructor(
      private readonly personService: PersonService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(personMeta.endpoint)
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

    @Get(`${personMeta.endpoint}/:personId`)
    @Audit(personMeta, "personId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("personId") personId: string,
    ) {
      return this.crud.findById(reply, personId);
    }

    @Post(personMeta.endpoint)
    @CacheInvalidate(personMeta)
    async create(@Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.create(reply, body);
    }

    @Put(`${personMeta.endpoint}/:personId`)
    @ValidateId("personId")
    @CacheInvalidate(personMeta, "personId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.update(reply, body);
    }

    @Patch(`${personMeta.endpoint}/:personId`)
    @ValidateId("personId")
    @CacheInvalidate(personMeta, "personId")
    async patch(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.patch(reply, body);
    }

    @Patch(`${personMeta.endpoint}/:personId/image`)
    @ValidateId("personId")
    @CacheInvalidate(personMeta, "personId")
    async updatePersonImage(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("personId") personId: string,
      @Body() body: PersonPatchImageDTO,
    ) {
      const response = await this.personService.patchImage({ data: body.data });
      reply.send(response);
    }

    @Delete(`${personMeta.endpoint}/:personId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(personMeta, "personId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("personId") personId: string,
    ) {
      return this.crud.delete(reply, personId);
    }

    @Get(`${accountMeta.endpoint}/:accountId/${descriptors.person.model.endpoint}`)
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
        relationship: descriptors.person.relationshipKeys.account,
        id: accountId,
        query,
        search,
        fetchAll,
        sort,
        orderBy,
      });
    }

    @Get(`${contactDetailMeta.endpoint}/:contactDetailId/${descriptors.person.model.endpoint}`)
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
        relationship: descriptors.person.relationshipKeys.contactDetail,
        id: contactDetailId,
        query,
        search,
        fetchAll,
        sort,
        orderBy,
      });
    }

    // Batch add contactdetails
    @Post(`${personMeta.endpoint}/:personId/${contactDetailMeta.endpoint}`)
    @CacheInvalidate(personMeta, "personId")
    async addContactdetails(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("personId") personId: string,
      @Body() body: PersonContactdetailsAddDTO,
    ) {
      return this.relationships.addToRelationship(
        reply,
        personId,
        descriptors.person.relationshipKeys.contactDetail,
        body.data,
      );
    }

    // Batch remove contactdetails
    @Delete(`${personMeta.endpoint}/:personId/${contactDetailMeta.endpoint}`)
    @CacheInvalidate(personMeta, "personId")
    async removeContactdetails(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("personId") personId: string,
      @Body() body: PersonContactdetailsRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        personId,
        descriptors.person.relationshipKeys.contactDetail,
        body.data,
      );
    }

    // Single add contactDetail
    @Post(`${personMeta.endpoint}/:personId/${contactDetailMeta.endpoint}/:contactDetailId`)
    @CacheInvalidate(personMeta, "personId")
    async addContactDetail(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("personId") personId: string,
      @Param("contactDetailId") contactDetailId: string,
      @Body() _body: PersonContactdetailsAddSingleDTO,
    ) {
      const response = await this.personService.addToRelationshipFromDTO({
        id: personId,
        relationship: descriptors.person.relationshipKeys.contactDetail,
        data: { id: contactDetailId, type: contactDetailMeta.endpoint },
      });
      reply.send(response);
    }

    // Single remove contactDetail
    @Delete(`${personMeta.endpoint}/:personId/${contactDetailMeta.endpoint}/:contactDetailId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(personMeta, "personId")
    async removeContactDetail(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("personId") personId: string,
      @Param("contactDetailId") contactDetailId: string,
    ) {
      await this.personService.removeFromRelationshipFromDTO({
        id: personId,
        relationship: descriptors.person.relationshipKeys.contactDetail,
        data: [{ id: contactDetailId, type: contactDetailMeta.endpoint }],
      });
      reply.send();
    }
  }

  setParamType(PersonController, "create", 1, dtos.Post);
  setParamType(PersonController, "update", 2, dtos.Put);
  setParamType(PersonController, "patch", 2, dtos.Patch);

  const generated = addToOneRoutes(PersonController, {
    meta: personMeta,
    idParam: "personId",
    dtoName: "Person",
    entries: config.relationships?.person,
    serviceProperty: "personService",
  });

  assertBodiesTyped(PersonController);

  decorateRoutes(
    PersonController,
    { ...PERSON_ROUTE_KINDS, ...Object.fromEntries(generated.map((route) => [route.name, route.kind])) },
    config.decorators?.person,
  );

  return decorateClass(PersonController, config.decorators?.person?.controller ?? []);
}
