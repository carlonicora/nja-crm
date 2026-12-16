import { CrmModules } from "../../crm.registry";
import { AccountInterface } from "../../account/data/AccountInterface";
import { ContactDetailInterface } from "../../contact-detail/data/ContactDetailInterface";
import { LocationInterface } from "../../location/data/LocationInterface";
import { PersonInput, PersonInterface } from "./PersonInterface";
import {
  AbstractApiData,
  type ApiDataInterface,
  type JsonApiHydratedDataInterface,
} from "@carlonicora/nextjs-jsonapi/core";
import { getCrmConfig } from "../../config/crm.config";

export class Person extends AbstractApiData implements PersonInterface {
  private _related: Record<string, ApiDataInterface | ApiDataInterface[] | undefined> = {};
  private _title?: string;
  private _first_name?: string;
  private _last_name?: string;
  private _image?: string;
  private _department?: string;
  private _role?: string;
  private _account?: AccountInterface & { role?: string };
  private _contactDetails?: ContactDetailInterface[];
  private _locations?: LocationInterface[];

  get name(): string {
    return `${this.first_name} ${this.last_name}`.trim();
  }

  get title(): string {
    return this._title ?? "";
  }

  get first_name(): string {
    return this._first_name ?? "";
  }

  get last_name(): string {
    return this._last_name ?? "";
  }

  get image(): string {
    return this._image ?? "";
  }

  get department(): string {
    return this._department ?? "";
  }

  get role(): string {
    return this._role ?? "";
  }

  get account(): AccountInterface & { role?: string } {
    if (this._account === undefined) throw new Error("JsonApi error: person account is missing");
    return this._account;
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

    this._title = data.jsonApi.attributes.title;
    this._first_name = data.jsonApi.attributes.first_name;
    this._last_name = data.jsonApi.attributes.last_name;
    this._image = data.jsonApi.attributes.image;
    this._department = data.jsonApi.attributes.department;
    this._role = data.jsonApi.relationships?.account?.meta?.role;
    this._account = this._readIncludedWithMeta<AccountInterface, { role?: string }>(
      data,
      "account",
      CrmModules.Account,
    ) as AccountInterface & { role?: string };
    this._contactDetails = this._readIncluded(
      data,
      "contactdetails",
      CrmModules.ContactDetail,
    ) as ContactDetailInterface[];
    this._locations = this._readIncluded(data, "locations", CrmModules.Location) as LocationInterface[];

    this._related = {};
    for (const relationship of getCrmConfig().relationships?.person ?? []) {
      const name = relationship.dtoKey ?? relationship.key;
      this._related[relationship.key] = relationship.fields
        ? this._readIncludedWithMeta<ApiDataInterface, Record<string, unknown>>(data, name, relationship.module())
        : this._readIncluded(data, name, relationship.module());
    }

    return this;
  }

  createJsonApi(data: PersonInput) {
    const response: any = {
      data: {
        type: CrmModules.Person.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.title !== undefined) response.data.attributes.title = data.title;
    if (data.first_name !== undefined) response.data.attributes.first_name = data.first_name;
    if (data.last_name !== undefined) response.data.attributes.last_name = data.last_name;
    if (data.image !== undefined) response.data.attributes.image = data.image;
    if (data.department !== undefined) response.data.attributes.department = data.department;
    if (data.accountId) {
      response.data.relationships.account = {
        data: {
          type: CrmModules.Account.name,
          id: data.accountId,
        },
        meta: {
          role: data.role,
        },
      };
    }
    if (data.contactDetailIds && data.contactDetailIds.length > 0) {
      response.data.relationships.contactdetails = {
        data: data.contactDetailIds.map((id) => ({
          type: CrmModules.ContactDetail.name,
          id,
        })),
      };
    }
    if (data.locationIds && data.locationIds.length > 0) {
      response.data.relationships.locations = {
        data: data.locationIds.map((id) => ({
          type: CrmModules.Location.name,
          id,
        })),
      };
    }

    for (const relationship of getCrmConfig().relationships?.person ?? []) {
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

  /** The body of the route that adds the configured link `key` to a person. */
  createAddRelatedJsonApi(params: { key: string; relatedId: string }) {
    const relationship = getCrmConfig().relationships?.person?.find((entry) => entry.key === params.key);
    if (!relationship) throw new Error(`nja-crm: person has no configured relationship "${params.key}"`);
    return { data: { type: relationship.module().name, id: params.relatedId } };
  }
}
