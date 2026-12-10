import { PipelineStageInterface } from "../../pipeline-stage/data/PipelineStageInterface";
import { PipelineInput, PipelineInterface } from "./PipelineInterface";
import { AbstractApiData, type ApiDataInterface, JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { getCrmConfig } from "../../config/crm.config";
import { CrmModules } from "../../crm.registry";

export class Pipeline extends AbstractApiData implements PipelineInterface {
  private _name?: string;
  private _currency?: string;
  private _pipelineStages?: PipelineStageInterface[];
  private _related: Record<string, ApiDataInterface | ApiDataInterface[] | undefined> = {};

  get name(): string {
    return this._name ?? "";
  }

  get currency(): string {
    return this._currency ?? "";
  }

  get pipelineStages(): PipelineStageInterface[] {
    return this._pipelineStages ?? [];
  }

  related<T extends ApiDataInterface = ApiDataInterface>(key: string): T | undefined {
    const value = this._related[key];
    return (Array.isArray(value) ? value[0] : value) as T | undefined;
  }

  relatedMany<T extends ApiDataInterface = ApiDataInterface>(key: string): T[] {
    const value = this._related[key];
    if (value === undefined) return [];
    return (Array.isArray(value) ? value : [value]) as T[];
  }

  rehydrate(data: JsonApiHydratedDataInterface): this {
    super.rehydrate(data);

    this._name = data.jsonApi.attributes.name;
    this._currency = data.jsonApi.attributes.currency;

    this._pipelineStages = this._readIncluded(
      data,
      "pipelinestages",
      CrmModules.PipelineStage,
    ) as PipelineStageInterface[];

    this._related = {};
    for (const relationship of getCrmConfig().relationships?.pipeline ?? []) {
      const name = relationship.dtoKey ?? relationship.key;
      this._related[relationship.key] = relationship.fields?.length
        ? this._readIncludedWithMeta(data, name, relationship.module())
        : this._readIncluded(data, name, relationship.module());
    }

    return this;
  }

  createJsonApi(data: PipelineInput) {
    const response: any = {
      data: {
        type: CrmModules.Pipeline.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.name !== undefined) response.data.attributes.name = data.name;
    if (data.currency !== undefined) response.data.attributes.currency = data.currency;

    for (const relationship of getCrmConfig().relationships?.pipeline ?? []) {
      if (relationship.readOnly) continue;
      const value = data.related?.[relationship.key];
      if (value === undefined || value === null) continue;
      const type = relationship.module().name;
      const ids = Array.isArray(value) ? value : [value];
      response.data.relationships[relationship.dtoKey ?? relationship.key] =
        relationship.cardinality === "many"
          ? { data: ids.map((id) => ({ type, id })) }
          : { data: { type, id: ids[0] } };
    }

    return response;
  }

  createAddRelatedJsonApi(params: { key: string; relatedId: string }) {
    const relationship = (getCrmConfig().relationships?.pipeline ?? []).find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: Pipeline has no configured relationship "${params.key}"`);
    return {
      data: {
        type: relationship.module().name,
        id: params.relatedId,
      },
    };
  }
}
