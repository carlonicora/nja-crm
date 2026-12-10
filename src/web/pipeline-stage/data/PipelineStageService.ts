import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { PipelineStageInput, PipelineStageInterface } from "./PipelineStageInterface";
import { CrmModules } from "../../crm.registry";
import { getCrmConfig } from "../../config/crm.config";
import { PipelineStage } from "./PipelineStage";

export class PipelineStageService extends AbstractService {
  static async findOne(params: { id: string }): Promise<PipelineStageInterface> {
    return this.callApi<PipelineStageInterface>({
      type: CrmModules.PipelineStage,
      method: HttpMethod.GET,
      endpoint: new EndpointCreator({ endpoint: CrmModules.PipelineStage, id: params.id }).generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<PipelineStageInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: CrmModules.PipelineStage });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.PipelineStage.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.PipelineStage.inclusions.lists.fields);
    if (CrmModules.PipelineStage.inclusions?.lists?.types)
      endpoint.limitToType(CrmModules.PipelineStage.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.PipelineStage,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByPipeline(params: {
    pipelineId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<PipelineStageInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: CrmModules.Pipeline,
      id: params.pipelineId,
      childEndpoint: CrmModules.PipelineStage,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (CrmModules.PipelineStage.inclusions?.lists?.fields)
      endpoint.limitToFields(CrmModules.PipelineStage.inclusions.lists.fields);
    if (CrmModules.PipelineStage.inclusions?.lists?.types)
      endpoint.limitToType(CrmModules.PipelineStage.inclusions.lists.types);

    return this.callApi({
      type: CrmModules.PipelineStage,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: PipelineStageInput): Promise<PipelineStageInterface> {
    return this.callApi({
      type: CrmModules.PipelineStage,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: CrmModules.PipelineStage }).generate(),
      input: params,
    });
  }

  static async update(params: PipelineStageInput): Promise<PipelineStageInterface> {
    return this.callApi({
      type: CrmModules.PipelineStage,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: CrmModules.PipelineStage, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { pipelineStageId: string }): Promise<void> {
    await this.callApi({
      type: CrmModules.PipelineStage,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: CrmModules.PipelineStage, id: params.pipelineStageId }).generate(),
    });
  }

  static async addRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = (getCrmConfig().relationships?.pipelineStage ?? []).find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: PipelineStage has no configured relationship "${params.key}"`);
    await this.callApi({
      type: CrmModules.PipelineStage,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.PipelineStage,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
      input: new PipelineStage().createAddRelatedJsonApi({ key: params.key, relatedId: params.relatedId }),
      overridesJsonApiCreation: true,
    });
  }

  static async removeRelated(params: { id: string; key: string; relatedId: string }): Promise<void> {
    const relationship = (getCrmConfig().relationships?.pipelineStage ?? []).find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: PipelineStage has no configured relationship "${params.key}"`);
    await this.callApi({
      type: CrmModules.PipelineStage,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: CrmModules.PipelineStage,
        id: params.id,
        childEndpoint: relationship.module(),
        childId: params.relatedId,
      }).generate(),
    });
  }
}
