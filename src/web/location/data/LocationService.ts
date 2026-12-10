import { CrmModules } from "../../crm.registry";
import { getCrmConfig } from "../../config/crm.config";
import { Location } from "./Location";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { LocationInput, LocationInterface } from "./LocationInterface";

export class LocationService extends AbstractService {
  static async findOne(params: { id: string }): Promise<LocationInterface> {
    return this.callApi<LocationInterface>({
      type: CrmModules.Location,
      method: HttpMethod.GET,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Location, id: params.id }).generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<LocationInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: CrmModules.Location });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Location.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Location.inclusions.lists.fields);
    if (CrmModules.Location.inclusions?.lists?.types) endpoint.limitToType(CrmModules.Location.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Location,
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
  }): Promise<LocationInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.Account,
      id: params.accountId,
      childEndpoint: CrmModules.Location,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Location.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Location.inclusions.lists.fields);
    if (CrmModules.Location.inclusions?.lists?.types) endpoint.limitToType(CrmModules.Location.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Location,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByPerson(params: {
    personId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<LocationInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.Person,
      id: params.personId,
      childEndpoint: CrmModules.Location,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Location.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Location.inclusions.lists.fields);
    if (CrmModules.Location.inclusions?.lists?.types) endpoint.limitToType(CrmModules.Location.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Location,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: LocationInput): Promise<LocationInterface> {
    return this.callApi({
      type: CrmModules.Location,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Location }).generate(),
      input: params,
    });
  }

  static async update(params: LocationInput): Promise<LocationInterface> {
    return this.callApi({
      type: CrmModules.Location,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Location, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<LocationInput, "id">>): Promise<LocationInterface> {
    return this.callApi({
      type: CrmModules.Location,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Location, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { locationId: string }): Promise<void> {
    await this.callApi({
      type: CrmModules.Location,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Location, id: params.locationId }).generate(),
    });
  }

  /** Adds the configured link `key` of a location to the record `relatedId`. */
  static async addRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = getCrmConfig().relationships?.location?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: location has no configured relationship "${params.key}"`);

    await this.callApi({
      type: CrmModules.Location,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Location,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
      input: new Location().createAddRelatedJsonApi({ key: params.key, relatedId: params.relatedId }),
      overridesJsonApiCreation: true,
    });
  }

  /** Removes the configured link `key` of a location to the record `relatedId`. */
  static async removeRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = getCrmConfig().relationships?.location?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: location has no configured relationship "${params.key}"`);

    await this.callApi({
      type: CrmModules.Location,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Location,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
    });
  }
}
