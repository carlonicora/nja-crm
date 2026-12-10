import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { AuditService, JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";
import { CRM_CONFIG, type CrmModuleConfig, PIPELINE_STAGE_DESCRIPTOR } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { CrmService } from "../../common/to-one.service";
import { PipelineStage } from "../entities/pipeline-stage";
import { PipelineStageRepository } from "../repositories/pipeline-stage.repository";

@Injectable()
export class PipelineStageService extends CrmService<PipelineStage> {
  constructor(
    jsonApiService: JsonApiService,
    private readonly pipelineStageRepository: PipelineStageRepository,
    clsService: ClsService,
    auditService: AuditService,
    @Inject(PIPELINE_STAGE_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<PipelineStage>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
  ) {
    super(jsonApiService, pipelineStageRepository, clsService, descriptor.model, auditService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - createFromDTO, putFromDTO, patchFromDTO
  // - findByRelated
}
