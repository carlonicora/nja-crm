import { PipelineStageInput, PipelineStageInterface } from "./PipelineStageInterface";
import { PipelineInterface } from "../../pipeline/data/PipelineInterface";
import { AbstractApiData, type ApiDataInterface, JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { getCrmConfig } from "../../config/crm.config";
import { CrmModules } from "../../crm.registry";

export class PipelineStage extends AbstractApiData implements PipelineStageInterface {
  private _name?: string;
  private _percentage?: number;
  private _is_won?: boolean;
  private _is_lost?: boolean;
  private _is_quoted?: boolean;
  private _color?: string;
  private _pipeline?: PipelineInterface;
  private _related: Record<string, ApiDataInterface | ApiDataInterface[] | undefined> = {};

  get name(): string {
    return this._name ?? "";
  }

  get percentage(): number {
    return this._percentage ?? 0;
  }

  get is_won(): boolean {
    return this._is_won ?? false;
  }

  get is_lost(): boolean {
    return this._is_lost ?? false;
  }

  get is_quoted(): boolean {
    return this._is_quoted ?? false;
  }

  get color(): string {
    return this._color ?? "";
  }

  get pipeline(): PipelineInterface {
    if (this._pipeline === undefined) throw new Error("JsonApi error: pipelineStage pipeline is missing");
    return this._pipeline;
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
    this._percentage = data.jsonApi.attributes.percentage;
    this._is_won = data.jsonApi.attributes.is_won;
    this._is_lost = data.jsonApi.attributes.is_lost;
    this._is_quoted = data.jsonApi.attributes.is_quoted;
    this._color = data.jsonApi.attributes.color;

    this._pipeline = this._readIncluded(data, "pipeline", CrmModules.Pipeline) as PipelineInterface;

    this._related = {};
    for (const relationship of getCrmConfig().relationships?.pipelineStage ?? []) {
      const name = relationship.dtoKey ?? relationship.key;
      this._related[relationship.key] = relationship.fields?.length
        ? this._readIncludedWithMeta(data, name, relationship.module())
        : this._readIncluded(data, name, relationship.module());
    }

    return this;
  }

  createJsonApi(data: PipelineStageInput) {
    const response: any = {
      data: {
        type: CrmModules.PipelineStage.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.name !== undefined) response.data.attributes.name = data.name;
    if (data.percentage !== undefined) response.data.attributes.percentage = data.percentage;
    if (data.is_won !== undefined) response.data.attributes.is_won = data.is_won;
    if (data.is_lost !== undefined) response.data.attributes.is_lost = data.is_lost;
    if (data.is_quoted !== undefined) response.data.attributes.is_quoted = data.is_quoted;
    if (data.color !== undefined) response.data.attributes.color = data.color;

    if (data.pipelineId) {
      response.data.relationships.pipeline = {
        data: {
          type: CrmModules.Pipeline.name,
          id: data.pipelineId,
        },
      };
    }

    for (const relationship of getCrmConfig().relationships?.pipelineStage ?? []) {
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
    const relationship = (getCrmConfig().relationships?.pipelineStage ?? []).find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: PipelineStage has no configured relationship "${params.key}"`);
    return {
      data: {
        type: relationship.module().name,
        id: params.relatedId,
      },
    };
  }
}
