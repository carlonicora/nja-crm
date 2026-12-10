import { AccountInterface } from "../../account/data/AccountInterface";
import { PersonInterface } from "../../person/data/PersonInterface";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export type LocationInput = {
  id: string;
  address: string;
  description?: string;
  geolocation?: string;
  is_primary?: boolean;
  street_number?: string;
  street?: string;
  city?: string;
  province?: string;
  region?: string;
  postcode?: string;
  country?: string;
  country_code?: string;
  accountId?: string;
  personId?: string;
  /** Configured links by key: an id, a list of ids, or null for an emptied to-one link (writes nothing). */
  related?: Record<string, string | string[] | null | undefined>;
};

export interface LocationInterface extends ApiDataInterface {
  get address(): string;
  get description(): string;
  get geolocation(): string;
  get is_primary(): boolean;
  get street_number(): string;
  get street(): string;
  get city(): string;
  get province(): string;
  get region(): string;
  get postcode(): string;
  get country(): string;
  get country_code(): string;
  get account(): AccountInterface | undefined;
  get person(): PersonInterface | undefined;
  related<T extends ApiDataInterface = ApiDataInterface>(key: string): T | undefined;
  relatedMany<T extends ApiDataInterface = ApiDataInterface>(key: string): T[];
}
