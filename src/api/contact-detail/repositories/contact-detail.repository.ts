import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { CrmRepository } from "../../common/to-one.repository";
import { CONTACT_DETAIL_DESCRIPTOR, CRM_CONFIG, type CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { ContactDetail } from "../entities/contact-detail";
import { contactDetailMeta } from "../entities/contact-detail.meta";

@Injectable()
export class ContactDetailRepository extends CrmRepository<ContactDetail> {
  constructor(
    neo4j: Neo4jService,
    securityService: SecurityService,
    clsService: ClsService,
    @Inject(CONTACT_DETAIL_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<ContactDetail>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
  ) {
    super(neo4j, securityService, clsService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated
  // - onModuleInit (creates constraints and indexes)

  // Add custom Cypher queries here if needed

  async unsetSiblingPrimaries(params: { contactDetailId: string }): Promise<void> {
    const query = this.neo4j.initQuery({ serialiser: this.descriptor.model });
    query.query += `
      ${this.buildDefaultMatch()}
      WHERE ${contactDetailMeta.nodeName}.id = $contactDetailId
        AND ${contactDetailMeta.nodeName}.isPrimary = true
      WITH ${contactDetailMeta.nodeName}
      MATCH (owner)-[:HAS_CONTACT_DETAIL]->(${contactDetailMeta.nodeName})
      WITH owner, ${contactDetailMeta.nodeName}
      MATCH (owner)-[:HAS_CONTACT_DETAIL]->(sibling:${contactDetailMeta.labelName})
      WHERE sibling.id <> $contactDetailId
        AND sibling.contactDetailType = ${contactDetailMeta.nodeName}.contactDetailType
        AND sibling.isPrimary = true
      SET sibling.isPrimary = false
    `;
    query.queryParams = { ...query.queryParams, contactDetailId: params.contactDetailId };
    await this.neo4j.writeOne(query);
  }
}
