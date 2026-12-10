import {
  AbstractService,
  AuditService,
  DataModelInterface,
  JsonApiService,
  RelationshipDef,
} from "@carlonicora/nestjs-neo4jsonapi";
import { NotFoundException } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import type { CrmDescriptor } from "../config/crm.descriptors";
import type { CrmRepository } from "./to-one.repository";

/**
 * Base of every CRM service: forwards the generic remove route (`to-one.routes.ts`) to the
 * repository's shared `removeToOneRelationship`.
 */
export abstract class CrmService<T extends { id: string; company?: { id: string } }> extends AbstractService<
  T,
  Record<string, RelationshipDef>
> {
  protected abstract readonly descriptor: CrmDescriptor<T>;

  constructor(
    jsonApiService: JsonApiService,
    private readonly crmRepository: CrmRepository<T>,
    clsService: ClsService,
    model: DataModelInterface<T>,
    auditService?: AuditService,
  ) {
    super(jsonApiService, crmRepository, clsService, model, auditService);
  }

  /**
   * Reads the source first, as `AbstractService.delete` does: a missing record answers 404, and
   * another company's record answers the repository's 403, before anything is written. A linked id
   * that is not linked removes nothing (204), as the library's `removeFromRelationship` does. No
   * audit entry: the library's relationship add/remove write none either.
   */
  async removeToOneRelationship(params: { id: string; key: string; linkedId: string }): Promise<void> {
    const source = await this.crmRepository.findById({ id: params.id });
    if (!source) throw new NotFoundException();
    await this.crmRepository.removeToOneRelationship(params);
  }
}
