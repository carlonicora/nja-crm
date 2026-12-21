import { Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { CrmRepository } from "../../common/to-one.repository";
import { CRM_CONFIG, type CrmModuleConfig, OPPORTUNITY_DESCRIPTOR } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { pipelineStageMeta } from "../../pipeline-stage/entities/pipeline-stage.meta";
import { pipelineMeta } from "../../pipeline/entities/pipeline.meta";
import type { StageKind } from "../services/opportunity-closed-date";
import { Opportunity } from "../entities/opportunity";
import { opportunityMeta } from "../entities/opportunity.meta";

@Injectable()
export class OpportunityRepository extends CrmRepository<Opportunity> {
  constructor(
    neo4j: Neo4jService,
    securityService: SecurityService,
    clsService: ClsService,
    @Inject(OPPORTUNITY_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<Opportunity>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
  ) {
    super(neo4j, securityService, clsService);
  }

  /**
   * The inherited statement, plus the stage's pipeline (`<node>_pipelineStage_pipeline`, which
   * EntityFactory nests under the stage).
   */
  protected buildReturnStatement(): string {
    return this.composeReturnStatement([]);
  }

  /**
   * Composes the inherited RETURN statement without editing its text. The inherited statement runs
   * unchanged in a subquery, on the opportunity imported under another name, so the outer query
   * can carry `carried` columns past the inherited WITH and add the stage's pipeline after it.
   * Output: the inherited columns, the pipeline column, the carried columns and the import
   * alias (`crm_<node>`, a node column EntityFactory does not read).
   */
  private composeReturnStatement(carried: string[]): string {
    const n = this.descriptor.model.nodeName;
    const imported = `crm_${n}`;

    return `
      WITH ${[`${n} AS ${imported}`, ...carried].join(", ")}
      CALL {
        WITH ${imported}
        WITH ${imported} AS ${n}
        ${super.buildReturnStatement()}
      }
      OPTIONAL MATCH (${n}_pipelineStage)-[:IN_PIPELINE]->(${n}_pipelineStage_pipeline:${pipelineMeta.labelName})
      RETURN *
    `;
  }

  /**
   * Every opportunity of the pipeline the board shows: the open ones, and the ones closed in the
   * last month. Unpaginated: the board shows them all. With the app's `opportunity.effectiveValue`
   * clauses, each carries the `effective_value` they bind.
   */
  async findManyByPipeline(params: { pipelineId: string }): Promise<Opportunity[]> {
    const query = this.neo4j.initQuery({
      serialiser: this.descriptor.model,
    });

    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    // The app's clauses bind `effective_value` for each opportunity; without them none is projected.
    const fragment = this.config.opportunity?.effectiveValue?.({ opportunity: opportunityMeta.nodeName });

    query.query += `
      ${this.buildDefaultMatch()}
      WITH ${opportunityMeta.nodeName}
      MATCH (${opportunityMeta.nodeName})-[:IN_STAGE]->(stage:${pipelineStageMeta.labelName})-[:IN_PIPELINE]->(pipeline:${pipelineMeta.labelName} {id: $pipelineId})
      WHERE (
        (COALESCE(stage.is_won, false) = false AND COALESCE(stage.is_lost, false) = false)
        OR (
          (stage.is_won = true OR stage.is_lost = true)
          AND ${opportunityMeta.nodeName}.closed_date >= date(left($oneMonthAgo, 10))
        )
      )
      WITH ${opportunityMeta.nodeName}
      ${fragment ? fragment.cypher : ""}
    `;

    query.queryParams = {
      ...query.queryParams,
      ...(fragment?.params ?? {}),
      pipelineId: params.pipelineId,
      oneMonthAgo: oneMonthAgo.toISOString(),
    };
    this.appendReturnStatement(query, undefined, {
      returnStatement: this.composeReturnStatement(fragment ? ["effective_value"] : []),
    });

    return this.neo4j.readMany(query);
  }

  /**
   * Deletes the opportunity. With the app's `opportunity.deleteWith` clauses, they run in the same
   * query, before the opportunity is deleted.
   */
  async delete(params: { id: string }): Promise<void> {
    const fragment = this.config.opportunity?.deleteWith?.({ opportunity: opportunityMeta.nodeName });
    if (!fragment) return super.delete(params);

    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    query.queryParams = { ...query.queryParams, ...(fragment.params ?? {}), searchValue: params.id };
    query.query += `
      ${this.buildDefaultMatch({ searchField: "id" })}
      ${fragment.cypher}
      DETACH DELETE ${opportunityMeta.nodeName}
    `;

    await this.neo4j.writeOne(query);
  }

  async getNextPositionInStage(stageId: string): Promise<number> {
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    query.query += `
      ${this.buildDefaultMatch()}
      WITH ${opportunityMeta.nodeName}
      MATCH (${opportunityMeta.nodeName})-[:IN_STAGE]->(stage:${pipelineStageMeta.labelName} {id: $stageId})
      RETURN count(${opportunityMeta.nodeName}) AS count
    `;
    query.queryParams = { ...query.queryParams, stageId };
    const rows = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => ({ count: row.count === null || row.count === undefined ? 0 : Number(row.count) }),
    });
    if (rows.length > 0) return (rows[0].count ?? 0) + 1;
    return 1;
  }

  async shiftPositionsInStage(
    stageId: string,
    fromPosition: number,
    delta: number,
    toPosition?: number,
  ): Promise<void> {
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    const toClause = toPosition !== undefined ? ` AND rel.position <= $toPosition` : "";
    query.query += `
      ${this.buildDefaultMatch()}
      WITH ${opportunityMeta.nodeName}
      MATCH (${opportunityMeta.nodeName})-[rel:IN_STAGE]->(stage:${pipelineStageMeta.labelName} {id: $stageId})
      WHERE rel.position >= $fromPosition${toClause}
      SET rel.position = rel.position + $delta
    `;
    query.queryParams = {
      ...query.queryParams,
      stageId,
      fromPosition,
      delta,
      ...(toPosition !== undefined ? { toPosition } : {}),
    };
    await this.neo4j.executeInTransaction([{ query: query.query, params: query.queryParams }]);
  }

  async getCurrentPosition(opportunityId: string): Promise<{ stageId: string; position: number }> {
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    query.query += `
      ${this.buildDefaultMatch()}
      WITH ${opportunityMeta.nodeName}
      MATCH (${opportunityMeta.nodeName} {id: $opportunityId})-[rel:IN_STAGE]->(stage:${pipelineStageMeta.labelName})
      RETURN stage.id AS stageId, rel.position AS position
    `;
    query.queryParams = { ...query.queryParams, opportunityId };
    const rows = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => ({
        stageId: row.stageId as string,
        position: row.position === null || row.position === undefined ? 0 : Number(row.position),
      }),
    });
    if (rows.length === 0) {
      throw new Error(`Opportunity ${opportunityId} has no IN_STAGE relationship`);
    }
    return { stageId: rows[0].stageId, position: rows[0].position ?? 0 };
  }

  /**
   * What the close-date rule (spec §4.2, C20) reads before a write: the current stage, its kind
   * ("won" wins over "lost", C29; "open" with no stage), the stored `closed_date` and the date of
   * `updatedAt`. Null when the caller's company has no such opportunity.
   */
  async findCloseState(params: { id: string }): Promise<{
    stageId: string | null;
    kind: StageKind;
    closedDate: string | null;
    updatedAtDate: string | null;
  } | null> {
    const n = opportunityMeta.nodeName;
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    query.queryParams = { ...query.queryParams, searchValue: params.id };
    query.query += `
      ${this.buildDefaultMatch({ searchField: "id" })}
      OPTIONAL MATCH (${n})-[:IN_STAGE]->(stage:${pipelineStageMeta.labelName})
      RETURN stage.id AS stageId,
        CASE WHEN coalesce(stage.is_won, false) THEN "won" WHEN coalesce(stage.is_lost, false) THEN "lost" ELSE "open" END AS kind,
        toString(${n}.closed_date) AS closedDate,
        toString(date(${n}.updatedAt)) AS updatedAtDate
    `;
    const rows = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => ({
        stageId: (row.stageId as string | null) ?? null,
        kind: row.kind as StageKind,
        closedDate: (row.closedDate as string | null) ?? null,
        updatedAtDate: (row.updatedAtDate as string | null) ?? null,
      }),
    });
    return rows[0] ?? null;
  }

  async getNextNumber(accountName: string): Promise<string> {
    const identifier = accountName
      .replace(/[^a-zA-Z]/g, "")
      .toUpperCase()
      .slice(0, 5);
    const year = new Date().getFullYear().toString();
    const prefix = `OPP-${identifier}-${year}-`;

    // Counts the caller's company's opportunities: the aggregation returns one row even when none match.
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    query.queryParams = { ...query.queryParams, prefix };
    query.query += `
      ${this.buildDefaultMatch()}
      WITH ${opportunityMeta.nodeName}
      WHERE ${opportunityMeta.nodeName}.name STARTS WITH $prefix
      WITH COALESCE(max(toInteger(replace(${opportunityMeta.nodeName}.name, $prefix, ''))), 0) + 1 AS nextNum
      RETURN nextNum
    `;

    const rows = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => ({ nextNum: row.nextNum === null || row.nextNum === undefined ? 1 : Number(row.nextNum) }),
    });

    const nextNum = rows[0]?.nextNum ?? 1;
    return `${prefix}${String(nextNum).padStart(4, "0")}`;
  }

  async backfillPositionsInStage(stageId: string): Promise<void> {
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    query.query += `
      ${this.buildDefaultMatch()}
      WITH ${opportunityMeta.nodeName}
      MATCH (${opportunityMeta.nodeName})-[rel:IN_STAGE]->(stage:${pipelineStageMeta.labelName} {id: $stageId})
      WITH rel, COALESCE(rel.position, 999999) AS sortPos
      ORDER BY sortPos
      WITH collect(rel) AS rels
      UNWIND range(0, size(rels)-1) AS idx
      SET (rels[idx]).position = idx + 1
    `;
    query.queryParams = { ...query.queryParams, stageId };
    await this.neo4j.executeInTransaction([{ query: query.query, params: query.queryParams }]);
  }
}
