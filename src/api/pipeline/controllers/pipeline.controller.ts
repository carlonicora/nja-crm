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
import { pipelineMeta } from "../entities/pipeline.meta";
import { PipelineService } from "../services/pipeline.service";

/** Handler name → route kind, for every fixed handler of the pipeline controller. */
export const PIPELINE_ROUTE_KINDS: Record<string, CrmRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
};

/**
 * Builds the pipeline controller for one configuration: today's routes, one add and one remove
 * route per configured to-one link, and the app's decorators. Built inside `CrmModule.forRoot`.
 */
export function buildPipelineController(
  config: CrmModuleConfig,
  _descriptors: CrmDescriptors,
  dtos: CrmWriteDtos,
): Type<unknown> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class PipelineController {
    private readonly crud = createCrudHandlers(() => this.pipelineService);
    private readonly relationships = createRelationshipHandlers(() => this.pipelineService);

    constructor(
      private readonly pipelineService: PipelineService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(pipelineMeta.endpoint)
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

    @Get(`${pipelineMeta.endpoint}/:pipelineId`)
    @Audit(pipelineMeta, "pipelineId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("pipelineId") pipelineId: string,
    ) {
      return this.crud.findById(reply, pipelineId);
    }

    @Post(pipelineMeta.endpoint)
    @CacheInvalidate(pipelineMeta)
    async create(@Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.create(reply, body);
    }

    @Put(`${pipelineMeta.endpoint}/:pipelineId`)
    @ValidateId("pipelineId")
    @CacheInvalidate(pipelineMeta, "pipelineId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: CrmWriteBody) {
      return this.crud.update(reply, body);
    }

    @Delete(`${pipelineMeta.endpoint}/:pipelineId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(pipelineMeta, "pipelineId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("pipelineId") pipelineId: string,
    ) {
      return this.crud.delete(reply, pipelineId);
    }
  }

  setParamType(PipelineController, "create", 1, dtos.Post);
  setParamType(PipelineController, "update", 2, dtos.Put);

  const generated = addToOneRoutes(PipelineController, {
    meta: pipelineMeta,
    idParam: "pipelineId",
    dtoName: "Pipeline",
    entries: config.relationships?.pipeline,
    serviceProperty: "pipelineService",
  });

  assertBodiesTyped(PipelineController);

  decorateRoutes(
    PipelineController,
    { ...PIPELINE_ROUTE_KINDS, ...Object.fromEntries(generated.map((route) => [route.name, route.kind])) },
    config.decorators?.pipeline,
  );

  return decorateClass(PipelineController, config.decorators?.pipeline?.controller ?? []);
}
