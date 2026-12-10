import { CrmModules } from "../../crm.registry";
import { getCrmConfig } from "../../config/crm.config";
import { Account } from "./Account";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { AccountInput, AccountInterface } from "./AccountInterface";

export class AccountService extends AbstractService {
  static async findOne(params: { id: string }): Promise<AccountInterface> {
    return this.callApi<AccountInterface>({
      type: CrmModules.Account,
      method: HttpMethod.GET,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Account, id: params.id }).generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    role?: string;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<AccountInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: CrmModules.Account });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (params.role) endpoint.addAdditionalParam("role", params.role);
    if (CrmModules.Account.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Account.inclusions.lists.fields);
    if (CrmModules.Account.inclusions?.lists?.types) endpoint.limitToType(CrmModules.Account.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Account,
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
  }): Promise<AccountInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.ContactDetail,
      id: params.contactDetailId,
      childEndpoint: CrmModules.Account,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Account.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Account.inclusions.lists.fields);
    if (CrmModules.Account.inclusions?.lists?.types) endpoint.limitToType(CrmModules.Account.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Account,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: AccountInput): Promise<AccountInterface> {
    return this.callApi({
      type: CrmModules.Account,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Account }).generate(),
      input: params,
    });
  }

  static async update(params: AccountInput): Promise<AccountInterface> {
    return this.callApi({
      type: CrmModules.Account,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Account, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<AccountInput, "id">>): Promise<AccountInterface> {
    return this.callApi({
      type: CrmModules.Account,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Account, id: params.id }).generate(),
      input: params,
    });
  }

  static async addContactDetail(params: { accountId: string; contactDetailId: string }): Promise<void> {
    await this.callApi({
      type: CrmModules.Account,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Account,
        id: params.accountId,
        childEndpoint: CrmModules.ContactDetail,
        childId: params.contactDetailId,
      }).generate(),
    });
  }

  static async delete(params: { accountId: string }): Promise<void> {
    await this.callApi({
      type: CrmModules.Account,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Account, id: params.accountId }).generate(),
      suppressGlobalError: true,
    });
  }

  /** Adds the configured link `key` of a account to the record `relatedId`. */
  static async addRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = getCrmConfig().relationships?.account?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: account has no configured relationship "${params.key}"`);

    await this.callApi({
      type: CrmModules.Account,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Account,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
      input: new Account().createAddRelatedJsonApi({ key: params.key, relatedId: params.relatedId }),
      overridesJsonApiCreation: true,
    });
  }

  /** Removes the configured link `key` of a account to the record `relatedId`. */
  static async removeRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = getCrmConfig().relationships?.account?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: account has no configured relationship "${params.key}"`);

    await this.callApi({
      type: CrmModules.Account,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Account,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
    });
  }
}
