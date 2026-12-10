import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { EmbedderService, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { CrmRepository } from "../../common/to-one.repository";
import { CRM_CONFIG, PERSON_DESCRIPTOR, type CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { Person } from "../entities/person";

@Injectable()
export class PersonRepository extends CrmRepository<Person> {
  constructor(
    neo4j: Neo4jService,
    securityService: SecurityService,
    clsService: ClsService,
    @Inject(PERSON_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<Person>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
    private readonly embedder: EmbedderService,
  ) {
    super(neo4j, securityService, clsService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated
  // - onModuleInit (creates constraints and indexes)

  async patchImage(params: { id: string; image: string }): Promise<void> {
    const { nodeName } = this.descriptor.model;
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });

    query.queryParams = {
      ...query.queryParams,
      searchValue: params.id,
      image: params.image,
    };

    query.query += `
      ${this.buildDefaultMatch({ searchField: "id" })}
      SET ${nodeName}.image = $image,
          ${nodeName}.updatedAt = datetime()
    `;

    await this.neo4j.writeOne(query);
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
}
