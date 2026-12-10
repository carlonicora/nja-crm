import { CrmModules } from "../../crm.registry";
import { getCrmConfig } from "../../config/crm.config";
import { Person } from "./Person";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { PersonInput, PersonInterface } from "./PersonInterface";

export class PersonService extends AbstractService {
  static async findOne(params: { id: string }): Promise<PersonInterface> {
    return this.callApi<PersonInterface>({
      type: CrmModules.Person,
      method: HttpMethod.GET,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Person, id: params.id }).generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<PersonInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: CrmModules.Person });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Person.inclusions?.lists?.fields) endpoint.limitToFields(CrmModules.Person.inclusions.lists.fields);
    if (CrmModules.Person.inclusions?.lists?.types) endpoint.limitToType(CrmModules.Person.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByAccount(params: {
    accountId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<PersonInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.Account,
      id: params.accountId,
      childEndpoint: CrmModules.Person,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Person.inclusions?.lists?.fields) endpoint.limitToFields(CrmModules.Person.inclusions.lists.fields);
    if (CrmModules.Person.inclusions?.lists?.types) endpoint.limitToType(CrmModules.Person.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByContactDetail(params: {
    contactDetailId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<PersonInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.ContactDetail,
      id: params.contactDetailId,
      childEndpoint: CrmModules.Person,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Person.inclusions?.lists?.fields) endpoint.limitToFields(CrmModules.Person.inclusions.lists.fields);
    if (CrmModules.Person.inclusions?.lists?.types) endpoint.limitToType(CrmModules.Person.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: PersonInput): Promise<PersonInterface> {
    return this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Person }).generate(),
      input: params,
    });
  }

  static async update(params: PersonInput): Promise<PersonInterface> {
    return this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Person, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<PersonInput, "id">>): Promise<PersonInterface> {
    return this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Person, id: params.id }).generate(),
      input: params,
    });
  }

  static async patchImage(params: { id: string; image: string }): Promise<PersonInterface> {
    return this.callApi<PersonInterface>({
      type: CrmModules.Person,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Person, id: params.id, childEndpoint: "image" }).generate(),
      input: params,
    });
  }

  static async addContactDetail(params: { personId: string; contactDetailId: string }): Promise<void> {
    await this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Person,
        id: params.personId,
        childEndpoint: CrmModules.ContactDetail,
        childId: params.contactDetailId,
      }).generate(),
    });
  }

  static async delete(params: { personId: string }): Promise<void> {
    await this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Person, id: params.personId }).generate(),
    });
  }

  /** Adds the configured link `key` of a person to the record `relatedId`. */
  static async addRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = getCrmConfig().relationships?.person?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: person has no configured relationship "${params.key}"`);

    await this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Person,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
      input: new Person().createAddRelatedJsonApi({ key: params.key, relatedId: params.relatedId }),
      overridesJsonApiCreation: true,
    });
  }

  /** Removes the configured link `key` of a person to the record `relatedId`. */
  static async removeRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = getCrmConfig().relationships?.person?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: person has no configured relationship "${params.key}"`);

    await this.callApi({
      type: CrmModules.Person,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Person,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
    });
  }
}
