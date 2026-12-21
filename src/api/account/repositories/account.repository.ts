import {
  buildListOrderByClause,
  codeOrderBy,
  EmbedderService,
  JsonApiCursorInterface,
  Neo4jService,
  SecurityService,
  type SortCriterion,
} from "@carlonicora/nestjs-neo4jsonapi";
import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { CrmRepository } from "../../common/to-one.repository";
import { ACCOUNT_DESCRIPTOR, CRM_CONFIG, type CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { Account } from "../entities/account";

@Injectable()
export class AccountRepository extends CrmRepository<Account> {
  constructor(
    neo4j: Neo4jService,
    securityService: SecurityService,
    clsService: ClsService,
    @Inject(ACCOUNT_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<Account>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
    private readonly embedder: EmbedderService,
  ) {
    super(neo4j, securityService, clsService);
  }

  async setNameEmbedding(params: { id: string; sourceText: string }): Promise<void> {
    const source = params.sourceText.trim();
    if (!source) return;

    const companyId = this.clsService.get<string>("companyId");
    if (!companyId) return;

    const { nodeName } = this.descriptor.model;

    const read = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    read.queryParams = { ...read.queryParams, searchValue: params.id };
    read.query += `
      ${this.buildDefaultMatch({ searchField: "id" })}
      RETURN ${nodeName}.name_embedding_source AS source
    `;

    const existing = await this.neo4j.readScalars({
      query: read.query,
      queryParams: read.queryParams,
      map: (row) => ({ source: row.source }),
    });

    if (!existing.length) return;

    const storedSource = existing[0].source;
    if (storedSource === source) return;

    const embedding = await this.embedder.vectoriseText({ text: source });

    const write = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    write.queryParams = { ...write.queryParams, searchValue: params.id, embedding, source };
    write.query += `
      ${this.buildDefaultMatch({ searchField: "id" })}
      SET ${nodeName}.name_embedding = $embedding,
          ${nodeName}.name_embedding_source = $source
    `;

    await this.neo4j.writeOne(write);
  }

  async findByRole(params: {
    role: string;
    fetchAll?: boolean;
    term?: string;
    orderByFields?: SortCriterion[];
    cursor?: JsonApiCursorInterface;
  }): Promise<Account[]> {
    const { nodeName } = this.descriptor.model;
    const query = this.neo4j.initQuery({
      serialiser: this.descriptor.model,
      cursor: params.cursor,
      fetchAll: params.fetchAll,
    });

    query.queryParams = {
      ...query.queryParams,
      role: params.role,
      term: params.term ? `*${params.term.toLowerCase()}*` : undefined,
    };

    const isSearch = !!params.term && !!this.descriptor.fulltextIndexName;
    const orderBy = buildListOrderByClause({
      nodeAlias: nodeName,
      sort: params.orderByFields,
      defaultOrderBy: codeOrderBy(`${nodeName}.name ASC`),
      scoreVariable: isSearch ? "score" : undefined,
    });

    if (isSearch) {
      query.query += this.buildFulltextAccessCheckedMatch({
        filterClause: `$role IN ${nodeName}.account_types`,
        orderByClause: orderBy,
      });
    } else {
      query.query += `
        ${this.buildDefaultMatch()}
        ${this.securityService.userHasAccess({ validator: () => this.buildUserHasAccess() })}
        WHERE $role IN ${nodeName}.account_types
        ${orderBy}
      `;
    }

    query.query += `
      {CURSOR}
    `;
    this.appendReturnStatement(query);

    return this.neo4j.readMany(query);
  }
}
