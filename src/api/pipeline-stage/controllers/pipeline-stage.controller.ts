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
import { pipelineMeta } from "../../pipeline/entities/pipeline.meta";
import { pipelineStageMeta } from "../entities/pipeline-stage.meta";
import { PipelineStageService } from "../services/pipeline-stage.service";

/** Handler name → route kind, for every fixed handler of the pipeline stage controller. */
export const PIPELINE_STAGE_ROUTE_KINDS: Record<string, CrmRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
  findByPipeline: "list",
};

/**
 * Builds the pipeline stage controller for one configuration: today's routes, one add and one
 * remove route per configured to-one link, and the app's decorators. Built inside `CrmModule.forRoot`.
 */
export function buildPipelineStageController(
  config: CrmModuleConfig,
  descriptors: CrmDescriptors,
  dtos: CrmWriteDtos,
): Type<unknown> {
  const descriptor = descriptors.pipelineStage;

  @UseGuards(JwtAuthGuard)
  @Controller()
  class PipelineStageController {
    private readonly crud = createCrudHandlers(() => this.pipelineStageService);
    private readonly relationships = createRelationshipHandlers(() => this.pipelineStageService);

    constructor(
      private readonly pipelineStageService: PipelineStageService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(pipelineStageMeta.endpoint)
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

    @Get(`${pipelineStageMeta.endpoint}/:pipelineStageId`)
    @Audit(pipelineStageMeta, "pipelineStageId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("pipelineStageId") pipelineStageId: string,
    ) {
      return this.crud.findById(reply, pipelineStageId);
    }

    @Post(pipelineStageMeta.endpoint)
    @CacheInvalidate(pipelineStageMeta)
    async create(@Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.create(reply, body);
    }

    @Put(`${pipelineStageMeta.endpoint}/:pipelineStageId`)
    @ValidateId("pipelineStageId")
    @CacheInvalidate(pipelineStageMeta, "pipelineStageId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.update(reply, body);
    }

    @Delete(`${pipelineStageMeta.endpoint}/:pipelineStageId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(pipelineStageMeta, "pipelineStageId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("pipelineStageId") pipelineStageId: string,
    ) {
      return this.crud.delete(reply, pipelineStageId);
    }

    @Get(`${pipelineMeta.endpoint}/:pipelineId/${pipelineStageMeta.endpoint}`)
    async findByPipeline(
      @Res() reply: FastifyReply,
      @Param("pipelineId") pipelineId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
      @Query("orderBy") orderBy?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: descriptor.relationshipKeys.pipeline,
        id: pipelineId,
        query,
        search,
        fetchAll,
        sort,
        orderBy,
      });
    }
  }

  setParamType(PipelineStageController, "create", 1, dtos.Post);
  setParamType(PipelineStageController, "update", 2, dtos.Put);

  const generated = addToOneRoutes(PipelineStageController, {
    meta: pipelineStageMeta,
    idParam: "pipelineStageId",
    dtoName: "PipelineStage",
    entries: config.relationships?.pipelineStage,
    serviceProperty: "pipelineStageService",
  });

  assertBodiesTyped(PipelineStageController);

  decorateRoutes(
    PipelineStageController,
    { ...PIPELINE_STAGE_ROUTE_KINDS, ...Object.fromEntries(generated.map((route) => [route.name, route.kind])) },
    config.decorators?.pipelineStage,
  );

  return decorateClass(PipelineStageController, config.decorators?.pipelineStage?.controller ?? []);
}
