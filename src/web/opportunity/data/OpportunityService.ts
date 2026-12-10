import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { OpportunityInput, OpportunityInterface } from "./OpportunityInterface";
import { CrmModules } from "../../crm.registry";
import { getCrmConfig } from "../../config/crm.config";
import { Opportunity } from "./Opportunity";

export class OpportunityService extends AbstractService {
  static async findOne(params: { id: string }): Promise<OpportunityInterface> {
    const endpoint = new EndpointCreator({ endpoint: CrmModules.Opportunity, id: params.id });
    if (CrmModules.Opportunity.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Opportunity.inclusions.lists.fields);
    if (CrmModules.Opportunity.inclusions?.lists?.types)
      endpoint.limitToType(CrmModules.Opportunity.inclusions.lists.types);
    return this.callApi<OpportunityInterface>({
      type: CrmModules.Opportunity,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<OpportunityInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: CrmModules.Opportunity });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Opportunity.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Opportunity.inclusions.lists.fields);
    if (CrmModules.Opportunity.inclusions?.lists?.types)
      endpoint.limitToType(CrmModules.Opportunity.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Opportunity,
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
  }): Promise<OpportunityInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.Account,
      id: params.accountId,
      childEndpoint: CrmModules.Opportunity,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Opportunity.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Opportunity.inclusions.lists.fields);
    if (CrmModules.Opportunity.inclusions?.lists?.types)
      endpoint.limitToType(CrmModules.Opportunity.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Opportunity,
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
  }): Promise<OpportunityInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.Person,
      id: params.personId,
      childEndpoint: CrmModules.Opportunity,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Opportunity.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Opportunity.inclusions.lists.fields);
    if (CrmModules.Opportunity.inclusions?.lists?.types)
      endpoint.limitToType(CrmModules.Opportunity.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Opportunity,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByPipelineStage(params: {
    pipelineStageId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<OpportunityInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.PipelineStage,
      id: params.pipelineStageId,
      childEndpoint: CrmModules.Opportunity,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Opportunity.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Opportunity.inclusions.lists.fields);
    if (CrmModules.Opportunity.inclusions?.lists?.types)
      endpoint.limitToType(CrmModules.Opportunity.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Opportunity,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async findManyByPipeline(params: { pipelineId: string }): Promise<OpportunityInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.Pipeline,
      id: params.pipelineId,
      childEndpoint: CrmModules.Opportunity,
    });

    if (CrmModules.Opportunity.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Opportunity.inclusions.lists.fields);
    if (CrmModules.Opportunity.inclusions?.lists?.types)
      endpoint.limitToType(CrmModules.Opportunity.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Opportunity,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async create(params: OpportunityInput): Promise<OpportunityInterface> {
    return this.callApi({
      type: CrmModules.Opportunity,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Opportunity }).generate(),
      input: params,
    });
  }

  static async update(params: OpportunityInput): Promise<OpportunityInterface> {
    return this.callApi({
      type: CrmModules.Opportunity,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Opportunity, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<OpportunityInput, "id">>): Promise<OpportunityInterface> {
    return this.callApi({
      type: CrmModules.Opportunity,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Opportunity, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { opportunityId: string }): Promise<void> {
    await this.callApi({
      type: CrmModules.Opportunity,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Opportunity, id: params.opportunityId }).generate(),
    });
  }

  static async addRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = (getCrmConfig().relationships?.opportunity ?? []).find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: Opportunity has no configured relationship "${params.key}"`);
    await this.callApi({
      type: CrmModules.Opportunity,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Opportunity,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
      input: new Opportunity().createAddRelatedJsonApi({ key: params.key, relatedId: params.relatedId }),
      overridesJsonApiCreation: true,
    });
  }

  static async removeRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = (getCrmConfig().relationships?.opportunity ?? []).find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: Opportunity has no configured relationship "${params.key}"`);
    await this.callApi({
      type: CrmModules.Opportunity,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Opportunity,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
    });
  }
}
