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
import { PipelineStageRepository } from "../../pipeline-stage/repositories/pipeline-stage.repository";
import { Opportunity } from "../entities/opportunity";
import { OpportunityRepository } from "../repositories/opportunity.repository";
import { resolveClosedDate, type StageKind } from "./opportunity-closed-date";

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
    private readonly pipelineStageRepository: PipelineStageRepository,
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
    const requested = this.requestedClosedDate(params.data);
    const repoParams = this.mapDTOToParams(params.data);
    await this.applyClosedDate(repoParams, "create", requested);
    if (repoParams.pipelineStage) {
      repoParams.position = await this.opportunityRepository.getNextPositionInStage(repoParams.pipelineStage);
    }
    return this.create(repoParams);
  }

  async putFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const requested = this.requestedClosedDate(params.data);
    const repoParams = this.mapDTOToParams(params.data, "put");
    await this.applyClosedDate(repoParams, "put", requested);
    if (repoParams.pipelineStage) {
      repoParams.position = await this.opportunityRepository.getNextPositionInStage(repoParams.pipelineStage);
    }
    return this.put(repoParams);
  }

  async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const requested = this.requestedClosedDate(params.data);
    const repoParams = this.mapDTOToPatchParams(params.data);
    const hasPosition = repoParams.position !== undefined;
    const hasStageChange = repoParams.pipelineStage !== undefined;

    if (!hasPosition) {
      await this.applyClosedDate(repoParams, "patch", requested);
      return this.patch(repoParams);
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
      await this.applyClosedDate(repoParams, "patch", requested);
      await this.opportunityRepository.shiftPositionsInStage(newStageId, newPosition, +1);
      const result = await this.patch(repoParams);
      await this.opportunityRepository.shiftPositionsInStage(oldStageId, oldPosition, -1);
      return result;
    } else {
      // Same-stage reorder: touches neither the close date nor its fill (C20)
      delete repoParams.closed_date;
      if (newPosition > oldPosition) {
        await this.opportunityRepository.shiftPositionsInStage(oldStageId, oldPosition + 1, -1, newPosition);
      } else if (newPosition < oldPosition) {
        await this.opportunityRepository.shiftPositionsInStage(newStageId, newPosition, +1, oldPosition - 1);
      }
      return this.patch(repoParams);
    }
  }

  /** The request's `closed_date`, read before mapping: `undefined` when the key is absent. */
  private requestedClosedDate(data: JsonApiDTOData): string | null | undefined {
    return data.attributes?.closed_date as string | null | undefined;
  }

  /**
   * Sets `closed_date` on the write's params by the rule of spec §4.2 / C20 (`resolveClosedDate`):
   * the stage before the write (none on create), the stage after it (the requested stage, else the
   * current one) and today as the UTC date (C4).
   */
  private async applyClosedDate(
    repoParams: { id: string; [key: string]: any },
    mode: "create" | "put" | "patch",
    requested: string | null | undefined,
  ): Promise<void> {
    const before =
      mode === "create" ? null : ((await this.opportunityRepository.findCloseState({ id: repoParams.id })) ?? null);
    const after: StageKind = repoParams.pipelineStage
      ? ((await this.pipelineStageRepository.findKind({ id: repoParams.pipelineStage })) ?? "open")
      : (before?.kind ?? "open");
    repoParams.closed_date = resolveClosedDate({
      before,
      after,
      requested,
      today: new Date().toISOString().slice(0, 10),
    });
  }

  /** Every opportunity the pipeline board shows, unpaginated: the list carries no pagination links. */
  async findManyByPipeline(params: { pipelineId: string }): Promise<JsonApiListDocument> {
    const data = await this.opportunityRepository.findManyByPipeline({ pipelineId: params.pipelineId });
    return this.jsonApiService.buildList(this.descriptor.model, data);
  }
}
