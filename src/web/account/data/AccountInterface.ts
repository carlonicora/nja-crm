import { ContactDetailInterface } from "../../contact-detail/data/ContactDetailInterface";
import { LocationInterface } from "../../location/data/LocationInterface";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import type { AccountStatus } from "../../../shared";

export type AccountInput = {
  id: string;
  name: string;
  description?: any;
  website?: string;
  legal_address?: string;
  street_number?: string;
  street?: string;
  city?: string;
  province?: string;
  region?: string;
  postcode?: string;
  country?: string;
  country_code?: string;
  image?: string;
  account_types?: string[];
  /** "" clears the status. */
  status?: AccountStatus | "";
  industry?: string;
  default_payment_terms?: number;
  base_currency?: string;
  contactDetailIds?: string[];
  /** Configured links by key: an id, a list of ids, or null for an emptied to-one link (writes nothing). */
  related?: Record<string, string | string[] | null | undefined>;
};

export interface AccountInterface extends ApiDataInterface {
  get name(): string;
  get description(): any;
  get website(): string;
  get legal_address(): string;
  get street_number(): string;
  get street(): string;
  get city(): string;
  get province(): string;
  get region(): string;
  get postcode(): string;
  get country(): string;
  get country_code(): string;
  get image(): string;
  get account_types(): string[];
  get status(): AccountStatus | undefined;
  get industry(): string;
  get default_payment_terms(): number;
  get base_currency(): string;
  get contactDetails(): ContactDetailInterface[];
  get locations(): LocationInterface[];
  related<T extends ApiDataInterface = ApiDataInterface>(key: string): T | undefined;
  relatedMany<T extends ApiDataInterface = ApiDataInterface>(key: string): T[];
}
