import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { AuditService, JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";
import { CRM_CONFIG, type CrmModuleConfig, PIPELINE_DESCRIPTOR } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { CrmService } from "../../common/to-one.service";
import { Pipeline } from "../entities/pipeline";
import { PipelineRepository } from "../repositories/pipeline.repository";

@Injectable()
export class PipelineService extends CrmService<Pipeline> {
  constructor(
    jsonApiService: JsonApiService,
    private readonly pipelineRepository: PipelineRepository,
    clsService: ClsService,
    auditService: AuditService,
    @Inject(PIPELINE_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<Pipeline>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
  ) {
    super(jsonApiService, pipelineRepository, clsService, descriptor.model, auditService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - createFromDTO, putFromDTO, patchFromDTO
  // - findByRelated
}
