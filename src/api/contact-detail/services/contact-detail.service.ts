import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { AuditService, JsonApiDTOData, JsonApiService, JsonApiSingleDocument } from "@carlonicora/nestjs-neo4jsonapi";
import { CONTACT_DETAIL_DESCRIPTOR, CRM_CONFIG, type CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { CrmService } from "../../common/to-one.service";
import { ContactDetail } from "../entities/contact-detail";
import { ContactDetailRepository } from "../repositories/contact-detail.repository";

@Injectable()
export class ContactDetailService extends CrmService<ContactDetail> {
  constructor(
    jsonApiService: JsonApiService,
    private readonly contactDetailRepository: ContactDetailRepository,
    clsService: ClsService,
    auditService: AuditService,
    @Inject(CONTACT_DETAIL_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<ContactDetail>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
  ) {
    super(jsonApiService, contactDetailRepository, clsService, descriptor.model, auditService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - createFromDTO, putFromDTO, patchFromDTO
  // - findByRelated

  // Add custom business logic methods here if needed

  async createFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const result = await super.createFromDTO(params);
    if (params.data.attributes?.isPrimary) {
      await this.contactDetailRepository.unsetSiblingPrimaries({
        contactDetailId: params.data.id,
      });
    }
    return result;
  }

  async putFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const result = await super.putFromDTO(params);
    if (params.data.attributes?.isPrimary) {
      await this.contactDetailRepository.unsetSiblingPrimaries({
        contactDetailId: params.data.id,
      });
    }
    return result;
  }
}
