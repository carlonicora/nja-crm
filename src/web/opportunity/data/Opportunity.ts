import { AccountInterface } from "../../account/data/AccountInterface";
import {
  OpportunityInput,
  OpportunityInterface,
  PersonRelationshipMeta,
  PipelineStageRelationshipMeta,
} from "./OpportunityInterface";
import { PersonInterface } from "../../person/data/PersonInterface";
import { PipelineStageInterface } from "../../pipeline-stage/data/PipelineStageInterface";
import {
  AbstractApiData,
  type ApiDataInterface,
  formatLocalDate,
  JsonApiHydratedDataInterface,
} from "@carlonicora/nextjs-jsonapi/core";
import { getCrmConfig } from "../../config/crm.config";
import { CrmModules } from "../../crm.registry";

export class Opportunity extends AbstractApiData implements OpportunityInterface {
  private _name?: string;
  private _value?: number;
  private _effective_value?: number;
  private _expected_close_date?: Date;
  private _closed_date?: Date;
  private _source?: string;
  private _notes?: any;
  private _account?: AccountInterface;
  private _persons?: (PersonInterface & PersonRelationshipMeta)[];
  private _pipelineStage?: PipelineStageInterface & PipelineStageRelationshipMeta;
  private _related: Record<string, ApiDataInterface | ApiDataInterface[] | undefined> = {};

  get name(): string {
    return this._name ?? "";
  }

  get value(): number | undefined {
    return this._value;
  }

  get effective_value(): number | undefined {
    return this._effective_value;
  }

  get expected_close_date(): Date | undefined {
    return this._expected_close_date;
  }

  get closed_date(): Date | undefined {
    return this._closed_date;
  }

  get source(): string {
    return this._source ?? "";
  }

  get notes(): any {
    return this._notes ?? [];
  }

  get account(): AccountInterface {
    if (this._account === undefined) throw new Error("JsonApi error: opportunity account is missing");
    return this._account;
  }

  get persons(): (PersonInterface & PersonRelationshipMeta)[] {
    return this._persons ?? [];
  }

  get pipelineStage(): PipelineStageInterface & PipelineStageRelationshipMeta {
    if (this._pipelineStage === undefined) throw new Error("JsonApi error: opportunity pipelineStage is missing");
    return this._pipelineStage;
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
    this._value = data.jsonApi.attributes.value ?? undefined;
    this._effective_value = data.jsonApi.attributes.effective_value ?? undefined;
    this._expected_close_date = data.jsonApi.attributes.expected_close_date
      ? new Date(data.jsonApi.attributes.expected_close_date)
      : undefined;
    this._closed_date = data.jsonApi.attributes.closed_date ? new Date(data.jsonApi.attributes.closed_date) : undefined;
    this._source = data.jsonApi.attributes.source;
    this._notes = data.jsonApi.attributes.notes ? JSON.parse(data.jsonApi.attributes.notes) : [];

    this._account = this._readIncluded(data, "account", CrmModules.Account) as AccountInterface;
    this._persons = this._readIncludedWithMeta<PersonInterface, PersonRelationshipMeta>(
      data,
      "persons",
      CrmModules.Person,
    ) as (PersonInterface & PersonRelationshipMeta)[];
    this._pipelineStage = this._readIncludedWithMeta<PipelineStageInterface, PipelineStageRelationshipMeta>(
      data,
      "pipelinestage",
      CrmModules.PipelineStage,
    ) as PipelineStageInterface & PipelineStageRelationshipMeta;

    this._related = {};
    for (const relationship of getCrmConfig().relationships?.opportunity ?? []) {
      const name = relationship.dtoKey ?? relationship.key;
      this._related[relationship.key] = relationship.fields
        ? this._readIncludedWithMeta(data, name, relationship.module())
        : this._readIncluded(data, name, relationship.module());
    }

    return this;
  }

  createJsonApi(data: OpportunityInput) {
    const response: any = {
      data: {
        type: CrmModules.Opportunity.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.name !== undefined) response.data.attributes.name = data.name;
    if (data.value !== undefined) response.data.attributes.value = data.value;
    if (data.expected_close_date !== undefined)
      response.data.attributes.expected_close_date = formatLocalDate(data.expected_close_date);
    if (data.closed_date !== undefined) response.data.attributes.closed_date = formatLocalDate(data.closed_date);
    if (data.source !== undefined) response.data.attributes.source = data.source;
    if (data.notes !== undefined) response.data.attributes.notes = JSON.stringify(data.notes);

    if (data.accountId) {
      response.data.relationships.account = {
        data: {
          type: CrmModules.Account.name,
          id: data.accountId,
        },
      };
    }
    if (data.personIds && data.personIds.length > 0) {
      response.data.relationships.persons = {
        data: data.personIds.map((id) => {
          const meta = data.personMeta?.find((m) => m.id === id);
          return {
            type: CrmModules.Person.name,
            id,
            ...(meta?.is_primary !== undefined ? { meta: { is_primary: meta.is_primary } } : {}),
          };
        }),
      };
    }
    if (data.pipelineStageId) {
      response.data.relationships.pipelinestage = {
        data: {
          type: CrmModules.PipelineStage.name,
          id: data.pipelineStageId,
          ...(data.position !== undefined ? { meta: { position: data.position } } : {}),
        },
      };
    }

    for (const relationship of getCrmConfig().relationships?.opportunity ?? []) {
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
    const relationship = (getCrmConfig().relationships?.opportunity ?? []).find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: Opportunity has no configured relationship "${params.key}"`);
    return {
      data: {
        type: relationship.module().name,
        id: params.relatedId,
      },
    };
  }
}
