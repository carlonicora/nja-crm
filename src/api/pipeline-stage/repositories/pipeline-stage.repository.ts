import { Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { CrmRepository } from "../../common/to-one.repository";
import { CRM_CONFIG, type CrmModuleConfig, PIPELINE_STAGE_DESCRIPTOR } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { PipelineStage } from "../entities/pipeline-stage";

@Injectable()
export class PipelineStageRepository extends CrmRepository<PipelineStage> {
  constructor(
    neo4j: Neo4jService,
    securityService: SecurityService,
    clsService: ClsService,
    @Inject(PIPELINE_STAGE_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<PipelineStage>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
  ) {
    super(neo4j, securityService, clsService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated
  // - onModuleInit (creates constraints and indexes)
}
