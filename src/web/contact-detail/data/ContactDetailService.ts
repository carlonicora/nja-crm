import { CrmModules } from "../../crm.registry";
import { getCrmConfig } from "../../config/crm.config";
import { ContactDetail } from "./ContactDetail";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { ContactDetailInput, ContactDetailInterface } from "./ContactDetailInterface";

export class ContactDetailService extends AbstractService {
  static async findOne(params: { id: string }): Promise<ContactDetailInterface> {
    return this.callApi<ContactDetailInterface>({
      type: CrmModules.ContactDetail,
      method: HttpMethod.GET,
      endpoint: new EndpointCreator({ endpoint: CrmModules.ContactDetail, id: params.id }).generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<ContactDetailInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: CrmModules.ContactDetail });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.ContactDetail.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.ContactDetail.inclusions.lists.fields);
    if (CrmModules.ContactDetail.inclusions?.lists?.types)
      endpoint.limitToType(CrmModules.ContactDetail.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.ContactDetail,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async create(params: ContactDetailInput): Promise<ContactDetailInterface> {
    return this.callApi({
      type: CrmModules.ContactDetail,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: CrmModules.ContactDetail }).generate(),
      input: params,
    });
  }

  static async update(params: ContactDetailInput): Promise<ContactDetailInterface> {
    return this.callApi({
      type: CrmModules.ContactDetail,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: CrmModules.ContactDetail, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { contactDetailId: string }): Promise<void> {
    await this.callApi({
      type: CrmModules.ContactDetail,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: CrmModules.ContactDetail, id: params.contactDetailId }).generate(),
    });
  }

  /** Adds the configured link `key` of a contactDetail to the record `relatedId`. */
  static async addRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = getCrmConfig().relationships?.contactDetail?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: contactDetail has no configured relationship "${params.key}"`);

    await this.callApi({
      type: CrmModules.ContactDetail,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.ContactDetail,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
      input: new ContactDetail().createAddRelatedJsonApi({ key: params.key, relatedId: params.relatedId }),
      overridesJsonApiCreation: true,
    });
  }

  /** Removes the configured link `key` of a contactDetail to the record `relatedId`. */
  static async removeRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = getCrmConfig().relationships?.contactDetail?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: contactDetail has no configured relationship "${params.key}"`);

    await this.callApi({
      type: CrmModules.ContactDetail,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.ContactDetail,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
    });
  }
}
