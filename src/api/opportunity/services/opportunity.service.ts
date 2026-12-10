import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import {
  AuditService,
  JsonApiDTOData,
  JsonApiService,
  JsonApiSingleDocument,
  JsonApiListDocument,
} from "@carlonicora/nestjs-neo4jsonapi";
import { AccountRepository } from "../../account/repositories/account.repository";
import { CRM_CONFIG, type CrmModuleConfig, OPPORTUNITY_DESCRIPTOR } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { CrmService } from "../../common/to-one.service";
import { Opportunity } from "../entities/opportunity";
import { OpportunityRepository } from "../repositories/opportunity.repository";

@Injectable()
export class OpportunityService extends CrmService<Opportunity> {
  constructor(
    jsonApiService: JsonApiService,
    private readonly opportunityRepository: OpportunityRepository,
    clsService: ClsService,
    auditService: AuditService,
    @Inject(OPPORTUNITY_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<Opportunity>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
    private readonly accountRepository: AccountRepository,
  ) {
    super(jsonApiService, opportunityRepository, clsService, descriptor.model, auditService);
  }

  async getNextOpportunityNumber(accountId: string): Promise<string> {
    const account = await this.accountRepository.findById({ id: accountId });
    if (!account) throw new Error(`Account ${accountId} not found`);
    return this.opportunityRepository.getNextNumber(account.name);
  }

  async getNextPositionInStage(stageId: string): Promise<number> {
    return this.opportunityRepository.getNextPositionInStage(stageId);
  }

  async createFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const repoParams = this.mapDTOToParams(params.data);
    if (repoParams.pipelineStage) {
      repoParams.position = await this.opportunityRepository.getNextPositionInStage(repoParams.pipelineStage);
    }
    return this.create(repoParams);
  }

  async putFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const repoParams = this.mapDTOToParams(params.data, "put");
    if (repoParams.pipelineStage) {
      repoParams.position = await this.opportunityRepository.getNextPositionInStage(repoParams.pipelineStage);
    }
    return this.put(repoParams);
  }

  async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const repoParams = this.mapDTOToPatchParams(params.data);
    const hasPosition = repoParams.position !== undefined;
    const hasStageChange = repoParams.pipelineStage !== undefined;

    if (!hasPosition) {
      return super.patchFromDTO(params);
    }

    const currentPos = await this.opportunityRepository.getCurrentPosition(repoParams.id);
    const oldStageId = currentPos.stageId;
    let oldPosition = currentPos.position;

    // Backfill null positions if needed (legacy data migration)
    if (oldPosition === 0) {
      await this.opportunityRepository.backfillPositionsInStage(oldStageId);
      const refreshed = await this.opportunityRepository.getCurrentPosition(repoParams.id);
      oldPosition = refreshed.position;
    }

    const newPosition = repoParams.position;
    const newStageId = hasStageChange ? repoParams.pipelineStage : oldStageId;

    if (newStageId !== oldStageId) {
      // Cross-stage move: make room in target, move, compact source
      await this.opportunityRepository.shiftPositionsInStage(newStageId, newPosition, +1);
      const result = await this.patch(repoParams);
      await this.opportunityRepository.shiftPositionsInStage(oldStageId, oldPosition, -1);
      return result;
    } else {
      // Same-stage reorder
      if (newPosition > oldPosition) {
        await this.opportunityRepository.shiftPositionsInStage(oldStageId, oldPosition + 1, -1, newPosition);
      } else if (newPosition < oldPosition) {
        await this.opportunityRepository.shiftPositionsInStage(newStageId, newPosition, +1, oldPosition - 1);
      }
      return this.patch(repoParams);
    }
  }

  /** Every opportunity the pipeline board shows, unpaginated: the list carries no pagination links. */
  async findManyByPipeline(params: { pipelineId: string }): Promise<JsonApiListDocument> {
    const data = await this.opportunityRepository.findManyByPipeline({ pipelineId: params.pipelineId });
    return this.jsonApiService.buildList(this.descriptor.model, data);
  }
}
