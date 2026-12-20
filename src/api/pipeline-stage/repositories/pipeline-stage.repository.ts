import { Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { CrmRepository } from "../../common/to-one.repository";
import { CRM_CONFIG, type CrmModuleConfig, PIPELINE_STAGE_DESCRIPTOR } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import type { StageKind } from "../../opportunity/services/opportunity-closed-date";
import { PipelineStage } from "../entities/pipeline-stage";
import { pipelineStageMeta } from "../entities/pipeline-stage.meta";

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

  /**
   * The stage's kind (spec §4.2): "won" when flagged won (also when flagged lost too, C29), "lost"
   * when flagged lost only, else "open". Null when the caller's company has no such stage.
   */
  async findKind(params: { id: string }): Promise<StageKind | null> {
    const n = pipelineStageMeta.nodeName;
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    query.queryParams = { ...query.queryParams, searchValue: params.id };
    query.query += `
      ${this.buildDefaultMatch({ searchField: "id" })}
      RETURN CASE WHEN coalesce(${n}.is_won, false) THEN "won" WHEN coalesce(${n}.is_lost, false) THEN "lost" ELSE "open" END AS kind
    `;
    const rows = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.kind as StageKind,
    });
    return rows[0] ?? null;
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated
  // - onModuleInit (creates constraints and indexes)
}
