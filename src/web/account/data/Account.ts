import { CrmModules } from "../../crm.registry";
import { AccountInput, AccountInterface } from "./AccountInterface";
import { ContactDetailInterface } from "../../contact-detail/data/ContactDetailInterface";
import { LocationInterface } from "../../location/data/LocationInterface";
import {
  AbstractApiData,
  type ApiDataInterface,
  type JsonApiHydratedDataInterface,
} from "@carlonicora/nextjs-jsonapi/core";
import { isAccountStatus, type AccountStatus } from "../../../shared";
import { getCrmConfig } from "../../config/crm.config";

export class Account extends AbstractApiData implements AccountInterface {
  private _name?: string;
  private _description?: any;
  private _website?: string;
  private _legal_address?: string;
  private _street_number?: string;
  private _street?: string;
  private _city?: string;
  private _province?: string;
  private _region?: string;
  private _postcode?: string;
  private _country?: string;
  private _country_code?: string;
  private _image?: string;
  private _account_types?: string[];
  private _status?: AccountStatus;
  private _industry?: string;
  private _default_payment_terms?: number;
  private _base_currency?: string;
  private _contactDetails?: ContactDetailInterface[];
  private _locations?: LocationInterface[];
  private _related: Record<string, ApiDataInterface | ApiDataInterface[] | undefined> = {};

  get name(): string {
    return this._name ?? "";
  }

  get description(): any {
    return this._description ?? [];
  }

  get website(): string {
    return this._website ?? "";
  }

  get legal_address(): string {
    return this._legal_address ?? "";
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

  get image(): string {
    return this._image ?? "";
  }

  get account_types(): string[] {
    return this._account_types ?? [];
  }

  get status(): AccountStatus | undefined {
    return this._status;
  }

  get industry(): string {
    return this._industry ?? "";
  }

  get default_payment_terms(): number {
    return this._default_payment_terms ?? 0;
  }

  get base_currency(): string {
    return this._base_currency ?? "";
  }

  get contactDetails(): ContactDetailInterface[] {
    return this._contactDetails ?? [];
  }

  get locations(): LocationInterface[] {
    return this._locations ?? [];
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
    this._description = data.jsonApi.attributes.description ? JSON.parse(data.jsonApi.attributes.description) : [];
    this._website = data.jsonApi.attributes.website;
    this._legal_address = data.jsonApi.attributes.legal_address;
    this._street_number = data.jsonApi.attributes.street_number;
    this._street = data.jsonApi.attributes.street;
    this._city = data.jsonApi.attributes.city;
    this._province = data.jsonApi.attributes.province;
    this._region = data.jsonApi.attributes.region;
    this._postcode = data.jsonApi.attributes.postcode;
    this._country = data.jsonApi.attributes.country;
    this._country_code = data.jsonApi.attributes.country_code;
    this._image = data.jsonApi.attributes.image;
    this._account_types = data.jsonApi.attributes.account_types ?? [];
    this._status = isAccountStatus(data.jsonApi.attributes.status) ? data.jsonApi.attributes.status : undefined;
    this._industry = data.jsonApi.attributes.industry;
    this._default_payment_terms = data.jsonApi.attributes.default_payment_terms;
    this._base_currency = data.jsonApi.attributes.base_currency;

    this._contactDetails = this._readIncluded(
      data,
      "contactdetails",
      CrmModules.ContactDetail,
    ) as ContactDetailInterface[];
    this._locations = this._readIncluded(data, "locations", CrmModules.Location) as LocationInterface[];

    this._related = {};
    for (const relationship of getCrmConfig().relationships?.account ?? []) {
      const name = relationship.dtoKey ?? relationship.key;
      this._related[relationship.key] = relationship.fields
        ? this._readIncludedWithMeta<ApiDataInterface, Record<string, unknown>>(data, name, relationship.module())
        : this._readIncluded(data, name, relationship.module());
    }

    return this;
  }

  createJsonApi(data: AccountInput) {
    const response: any = {
      data: {
        type: CrmModules.Account.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.name !== undefined) response.data.attributes.name = data.name;
    if (data.description !== undefined) response.data.attributes.description = JSON.stringify(data.description);
    if (data.website !== undefined) response.data.attributes.website = data.website;
    if (data.legal_address !== undefined) response.data.attributes.legal_address = data.legal_address;
    if (data.street_number !== undefined) response.data.attributes.street_number = data.street_number;
    if (data.street !== undefined) response.data.attributes.street = data.street;
    if (data.city !== undefined) response.data.attributes.city = data.city;
    if (data.province !== undefined) response.data.attributes.province = data.province;
    if (data.region !== undefined) response.data.attributes.region = data.region;
    if (data.postcode !== undefined) response.data.attributes.postcode = data.postcode;
    if (data.country !== undefined) response.data.attributes.country = data.country;
    if (data.country_code !== undefined) response.data.attributes.country_code = data.country_code;
    if (data.image !== undefined) response.data.attributes.image = data.image;
    if (data.account_types !== undefined) response.data.attributes.account_types = data.account_types;
    if (data.status !== undefined) response.data.attributes.status = data.status;
    if (data.industry !== undefined) response.data.attributes.industry = data.industry;
    if (data.default_payment_terms !== undefined)
      response.data.attributes.default_payment_terms = data.default_payment_terms;
    if (data.base_currency !== undefined) response.data.attributes.base_currency = data.base_currency;

    if (data.contactDetailIds && data.contactDetailIds.length > 0) {
      response.data.relationships.contactdetails = {
        data: data.contactDetailIds.map((id) => ({
          type: CrmModules.ContactDetail.name,
          id,
        })),
      };
    }

    for (const relationship of getCrmConfig().relationships?.account ?? []) {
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

  /** The body of the route that adds the configured link `key` to an account. */
  createAddRelatedJsonApi(params: { key: string; relatedId: string }) {
    const relationship = getCrmConfig().relationships?.account?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: account has no configured relationship "${params.key}"`);
    return { data: { type: relationship.module().name, id: params.relatedId } };
  }
}
