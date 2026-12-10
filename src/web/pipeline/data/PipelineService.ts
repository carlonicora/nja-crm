import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { PipelineInput, PipelineInterface } from "./PipelineInterface";
import { CrmModules } from "../../crm.registry";
import { getCrmConfig } from "../../config/crm.config";
import { Pipeline } from "./Pipeline";

export class PipelineService extends AbstractService {
  static async findOne(params: { id: string }): Promise<PipelineInterface> {
    return this.callApi<PipelineInterface>({
      type: CrmModules.Pipeline,
      method: HttpMethod.GET,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Pipeline, id: params.id }).generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<PipelineInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: CrmModules.Pipeline });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.Pipeline.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.Pipeline.inclusions.lists.fields);
    if (CrmModules.Pipeline.inclusions?.lists?.types) endpoint.limitToType(CrmModules.Pipeline.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.Pipeline,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async create(params: PipelineInput): Promise<PipelineInterface> {
    return this.callApi({
      type: CrmModules.Pipeline,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Pipeline }).generate(),
      input: params,
    });
  }

  static async update(params: PipelineInput): Promise<PipelineInterface> {
    return this.callApi({
      type: CrmModules.Pipeline,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Pipeline, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { pipelineId: string }): Promise<void> {
    await this.callApi({
      type: CrmModules.Pipeline,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: CrmModules.Pipeline, id: params.pipelineId }).generate(),
    });
  }

  static async addRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = (getCrmConfig().relationships?.pipeline ?? []).find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: Pipeline has no configured relationship "${params.key}"`);
    await this.callApi({
      type: CrmModules.Pipeline,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Pipeline,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
      input: new Pipeline().createAddRelatedJsonApi({ key: params.key, relatedId: params.relatedId }),
      overridesJsonApiCreation: true,
    });
  }

  static async removeRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = (getCrmConfig().relationships?.pipeline ?? []).find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: Pipeline has no configured relationship "${params.key}"`);
    await this.callApi({
      type: CrmModules.Pipeline,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.Pipeline,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
    });
  }
}
