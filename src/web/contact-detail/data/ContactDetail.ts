import { CrmModules } from "../../crm.registry";
import { ContactDetailInput, ContactDetailInterface } from "./ContactDetailInterface";
import {
  AbstractApiData,
  type ApiDataInterface,
  type JsonApiHydratedDataInterface,
} from "@carlonicora/nextjs-jsonapi/core";
import { getCrmConfig } from "../../config/crm.config";

export class ContactDetail extends AbstractApiData implements ContactDetailInterface {
  private _related: Record<string, ApiDataInterface | ApiDataInterface[] | undefined> = {};
  private _value?: string;
  private _contactDetailType?: any;
  private _label?: string;
  private _isPrimary?: boolean;

  get value(): string {
    return this._value ?? "";
  }

  get contactDetailType(): any {
    return this._contactDetailType ?? undefined;
  }

  get label(): string {
    return this._label ?? "";
  }

  get isPrimary(): boolean {
    return this._isPrimary ?? false;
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

    this._value = data.jsonApi.attributes.value;
    this._contactDetailType = data.jsonApi.attributes.contactDetailType;
    this._label = data.jsonApi.attributes.label;
    this._isPrimary = data.jsonApi.attributes.isPrimary;

    this._related = {};
    for (const relationship of getCrmConfig().relationships?.contactDetail ?? []) {
      const name = relationship.dtoKey ?? relationship.key;
      this._related[relationship.key] = relationship.fields
        ? this._readIncludedWithMeta<ApiDataInterface, Record<string, unknown>>(data, name, relationship.module())
        : this._readIncluded(data, name, relationship.module());
    }

    return this;
  }

  createJsonApi(data: ContactDetailInput) {
    const response: any = {
      data: {
        type: CrmModules.ContactDetail.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.value !== undefined) response.data.attributes.value = data.value;
    if (data.contactDetailType !== undefined) response.data.attributes.contactDetailType = data.contactDetailType;
    if (data.label !== undefined) response.data.attributes.label = data.label;
    if (data.isPrimary !== undefined) response.data.attributes.isPrimary = data.isPrimary;

    for (const relationship of getCrmConfig().relationships?.contactDetail ?? []) {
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

  /** The body of the route that adds the configured link `key` to a contactDetail. */
  createAddRelatedJsonApi(params: { key: string; relatedId: string }) {
    const relationship = getCrmConfig().relationships?.contactDetail?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: contactDetail has no configured relationship "${params.key}"`);
    return { data: { type: relationship.module().name, id: params.relatedId } };
  }
}
