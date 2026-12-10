import { CrmModules } from "../../crm.registry";
import { LocationInput, LocationInterface } from "./LocationInterface";
import { AccountInterface } from "../../account/data/AccountInterface";
import { PersonInterface } from "../../person/data/PersonInterface";
import {
  AbstractApiData,
  type ApiDataInterface,
  type JsonApiHydratedDataInterface,
} from "@carlonicora/nextjs-jsonapi/core";
import { getCrmConfig } from "../../config/crm.config";

export class Location extends AbstractApiData implements LocationInterface {
  private _related: Record<string, ApiDataInterface | ApiDataInterface[] | undefined> = {};
  private _address?: string;
  private _description?: string;
  private _geolocation?: string;
  private _is_primary?: boolean;
  private _street_number?: string;
  private _street?: string;
  private _city?: string;
  private _province?: string;
  private _region?: string;
  private _postcode?: string;
  private _country?: string;
  private _country_code?: string;
  private _account?: AccountInterface;
  private _person?: PersonInterface;

  get address(): string {
    return this._address ?? "";
  }

  get description(): string {
    return this._description ?? "";
  }

  get geolocation(): string {
    return this._geolocation ?? "";
  }

  get is_primary(): boolean {
    return this._is_primary ?? false;
  }

  get street_number(): string {
    return this._street_number ?? "";
  }
  get street(): string {
    return this._street ?? "";
  }
  get city(): string {
    return this._city ?? "";
  }
  get province(): string {
    return this._province ?? "";
  }
  get region(): string {
    return this._region ?? "";
  }
  get postcode(): string {
    return this._postcode ?? "";
  }
  get country(): string {
    return this._country ?? "";
  }
  get country_code(): string {
    return this._country_code ?? "";
  }

  get account(): AccountInterface | undefined {
    return this._account;
  }

  get person(): PersonInterface | undefined {
    return this._person;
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

    this._address = data.jsonApi.attributes.address;
    this._description = data.jsonApi.attributes.description;
    this._geolocation = data.jsonApi.attributes.geolocation;
    this._is_primary = data.jsonApi.attributes.is_primary;
    this._street_number = data.jsonApi.attributes.street_number;
    this._street = data.jsonApi.attributes.street;
    this._city = data.jsonApi.attributes.city;
    this._province = data.jsonApi.attributes.province;
    this._region = data.jsonApi.attributes.region;
    this._postcode = data.jsonApi.attributes.postcode;
    this._country = data.jsonApi.attributes.country;
    this._country_code = data.jsonApi.attributes.country_code;

    this._account = this._readIncluded(data, "account", CrmModules.Account) as AccountInterface | undefined;
    this._person = this._readIncluded(data, "person", CrmModules.Person) as PersonInterface | undefined;

    this._related = {};
    for (const relationship of getCrmConfig().relationships?.location ?? []) {
      const name = relationship.dtoKey ?? relationship.key;
      this._related[relationship.key] = relationship.fields
        ? this._readIncludedWithMeta<ApiDataInterface, Record<string, unknown>>(data, name, relationship.module())
        : this._readIncluded(data, name, relationship.module());
    }

    return this;
  }

  createJsonApi(data: LocationInput) {
    const response: any = {
      data: {
        type: CrmModules.Location.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.address !== undefined) response.data.attributes.address = data.address;
    if (data.description !== undefined) response.data.attributes.description = data.description;
    if (data.geolocation !== undefined) response.data.attributes.geolocation = data.geolocation;
    if (data.is_primary !== undefined) response.data.attributes.is_primary = data.is_primary;
    if (data.street_number !== undefined) response.data.attributes.street_number = data.street_number;
    if (data.street !== undefined) response.data.attributes.street = data.street;
    if (data.city !== undefined) response.data.attributes.city = data.city;
    if (data.province !== undefined) response.data.attributes.province = data.province;
    if (data.region !== undefined) response.data.attributes.region = data.region;
    if (data.postcode !== undefined) response.data.attributes.postcode = data.postcode;
    if (data.country !== undefined) response.data.attributes.country = data.country;
    if (data.country_code !== undefined) response.data.attributes.country_code = data.country_code;

    if (data.accountId) {
      response.data.relationships.account = {
        data: {
          type: CrmModules.Account.name,
          id: data.accountId,
        },
      };
    }
    if (data.personId) {
      response.data.relationships.person = {
        data: {
          type: CrmModules.Person.name,
          id: data.personId,
        },
      };
    }

    for (const relationship of getCrmConfig().relationships?.location ?? []) {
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

  /** The body of the route that adds the configured link `key` to a location. */
  createAddRelatedJsonApi(params: { key: string; relatedId: string }) {
    const relationship = getCrmConfig().relationships?.location?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: location has no configured relationship "${params.key}"`);
    return { data: { type: relationship.module().name, id: params.relatedId } };
  }
}
