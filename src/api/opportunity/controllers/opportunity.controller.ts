import {
  BadRequestException,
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
import { assertBodiesTyped, decorateClass, decorateRoutes, setParamType } from "../../common/decorate";
import type { CrmWriteBody, CrmWriteDtos } from "../../common/dtos";
import { addToOneRoutes } from "../../common/to-one.routes";
import type { CrmModuleConfig, CrmRouteKind } from "../../config/crm.config";
import type { CrmDescriptors } from "../../config/crm.descriptors";
import { personMeta } from "../../person/entities/person.meta";
import { pipelineStageMeta } from "../../pipeline-stage/entities/pipeline-stage.meta";
import { pipelineMeta } from "../../pipeline/entities/pipeline.meta";
import {
  OpportunityPersonsAddDTO,
  OpportunityPersonsAddSingleDTO,
  OpportunityPersonsRemoveDTO,
} from "../dtos/opportunity.relationship.dto";
import { opportunityMeta } from "../entities/opportunity.meta";
import { OpportunityService } from "../services/opportunity.service";

/** Handler name → route kind, for every fixed handler of the opportunity controller. */
export const OPPORTUNITY_ROUTE_KINDS: Record<string, CrmRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  patch: "update",
  delete: "delete",
  findByAccount: "list",
  findByPerson: "list",
  findByPipelineStage: "list",
  findByPipeline: "list",
  addPersons: "update",
  removePersons: "update",
  addPerson: "update",
  removePerson: "update",
};

/**
 * Builds the opportunity controller for one configuration: today's routes, one add and one remove
 * route per configured to-one link, and the app's decorators. Built inside `CrmModule.forRoot`.
 */
export function buildOpportunityController(
  config: CrmModuleConfig,
  descriptors: CrmDescriptors,
  dtos: CrmWriteDtos,
): Type<unknown> {
  const descriptor = descriptors.opportunity;

  @UseGuards(JwtAuthGuard)
  @Controller()
  class OpportunityController {
    private readonly crud = createCrudHandlers(() => this.opportunityService);
    private readonly relationships = createRelationshipHandlers(() => this.opportunityService);

    constructor(
      private readonly opportunityService: OpportunityService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(opportunityMeta.endpoint)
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

    @Get(`${opportunityMeta.endpoint}/:opportunityId`)
    @Audit(opportunityMeta, "opportunityId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("opportunityId") opportunityId: string,
    ) {
      return this.crud.findById(reply, opportunityId);
    }

    @Post(opportunityMeta.endpoint)
    @CacheInvalidate(opportunityMeta)
    async create(@Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      // The DTO requires one account; a list or a missing account never reaches here past the ValidationPipe.
      const account = body.data.relationships?.account?.data;
      if (!account || Array.isArray(account)) throw new BadRequestException("An opportunity needs one account");
      const nextName = await this.opportunityService.getNextOpportunityNumber(account.id);
      body.data.attributes = { ...body.data.attributes, name: nextName };
      return this.crud.create(reply, body);
    }

    @Put(`${opportunityMeta.endpoint}/:opportunityId`)
    @ValidateId("opportunityId")
    @CacheInvalidate(opportunityMeta, "opportunityId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.update(reply, body);
    }

    @Patch(`${opportunityMeta.endpoint}/:opportunityId`)
    @ValidateId("opportunityId")
    @CacheInvalidate(opportunityMeta, "opportunityId")
    async patch(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.patch(reply, body);
    }

    @Delete(`${opportunityMeta.endpoint}/:opportunityId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(opportunityMeta, "opportunityId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("opportunityId") opportunityId: string,
    ) {
      return this.crud.delete(reply, opportunityId);
    }

    @Get(`${accountMeta.endpoint}/:accountId/${opportunityMeta.endpoint}`)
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
        relationship: descriptor.relationshipKeys.account,
        id: accountId,
        query,
        search,
        fetchAll,
        sort,
        orderBy,
      });
    }

    @Get(`${personMeta.endpoint}/:personId/${opportunityMeta.endpoint}`)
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
        relationship: descriptor.relationshipKeys.person,
        id: personId,
        query,
        search,
        fetchAll,
        sort,
        orderBy,
      });
    }

    @Get(`${pipelineStageMeta.endpoint}/:pipelineStageId/${opportunityMeta.endpoint}`)
    async findByPipelineStage(
      @Res() reply: FastifyReply,
      @Param("pipelineStageId") pipelineStageId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
      @Query("orderBy") orderBy?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: descriptor.relationshipKeys.pipelineStage,
        id: pipelineStageId,
        query,
        search,
        fetchAll,
        sort,
        orderBy,
      });
    }

    @Get(`${pipelineMeta.endpoint}/:pipelineId/${opportunityMeta.endpoint}`)
    async findByPipeline(@Res() reply: FastifyReply, @Param("pipelineId") pipelineId: string) {
      const response = await this.opportunityService.findManyByPipeline({ pipelineId });
      reply.send(response);
    }

    // Batch add persons
    @Post(`${opportunityMeta.endpoint}/:opportunityId/${personMeta.endpoint}`)
    @CacheInvalidate(opportunityMeta, "opportunityId")
    async addPersons(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("opportunityId") opportunityId: string,
      @Body() body: OpportunityPersonsAddDTO,
    ) {
      return this.relationships.addToRelationship(reply, opportunityId, descriptor.relationshipKeys.person, body.data);
    }

    // Batch remove persons
    @Delete(`${opportunityMeta.endpoint}/:opportunityId/${personMeta.endpoint}`)
    @CacheInvalidate(opportunityMeta, "opportunityId")
    async removePersons(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("opportunityId") opportunityId: string,
      @Body() body: OpportunityPersonsRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        opportunityId,
        descriptor.relationshipKeys.person,
        body.data,
      );
    }

    // Single add person
    @Post(`${opportunityMeta.endpoint}/:opportunityId/${personMeta.endpoint}/:personId`)
    @CacheInvalidate(opportunityMeta, "opportunityId")
    async addPerson(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("opportunityId") opportunityId: string,
      @Param("personId") personId: string,
      @Body() body: OpportunityPersonsAddSingleDTO,
    ) {
      const response = await this.opportunityService.addToRelationshipFromDTO({
        id: opportunityId,
        relationship: descriptor.relationshipKeys.person,
        data: { id: personId, type: personMeta.endpoint, meta: body.data?.meta },
      });
      reply.send(response);
    }

    // Single remove person
    @Delete(`${opportunityMeta.endpoint}/:opportunityId/${personMeta.endpoint}/:personId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(opportunityMeta, "opportunityId")
    async removePerson(
      @Req() _request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("opportunityId") opportunityId: string,
      @Param("personId") personId: string,
    ) {
      await this.opportunityService.removeFromRelationshipFromDTO({
        id: opportunityId,
        relationship: descriptor.relationshipKeys.person,
        data: [{ id: personId, type: personMeta.endpoint }],
      });
      reply.send();
    }
  }

  setParamType(OpportunityController, "create", 1, dtos.Post);
  setParamType(OpportunityController, "update", 2, dtos.Put);
  setParamType(OpportunityController, "patch", 2, dtos.Patch);

  const generated = addToOneRoutes(OpportunityController, {
    meta: opportunityMeta,
    idParam: "opportunityId",
    dtoName: "Opportunity",
    entries: config.relationships?.opportunity,
    serviceProperty: "opportunityService",
  });

  assertBodiesTyped(OpportunityController);

  decorateRoutes(
    OpportunityController,
    { ...OPPORTUNITY_ROUTE_KINDS, ...Object.fromEntries(generated.map((route) => [route.name, route.kind])) },
    config.decorators?.opportunity,
  );

  return decorateClass(OpportunityController, config.decorators?.opportunity?.controller ?? []);
}
