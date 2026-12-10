import { AccountInterface } from "../../account/data/AccountInterface";
import { ContactDetailInterface } from "../../contact-detail/data/ContactDetailInterface";
import { LocationInterface } from "../../location/data/LocationInterface";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export type PersonInput = {
  id: string;
  title?: string;
  first_name: string;
  last_name: string;
  image?: string;
  department?: string;
  accountId: string;
  role?: string;
  contactDetailIds?: string[];
  locationIds?: string[];
  /** Configured links by key: an id, a list of ids, or null for an emptied to-one link (writes nothing). */
  related?: Record<string, string | string[] | null | undefined>;
};

export interface PersonInterface extends ApiDataInterface {
  get name(): string;
  get title(): string;
  get first_name(): string;
  get last_name(): string;
  get image(): string;
  get department(): string;
  get role(): string;
  get account(): AccountInterface & { role?: string };
  get contactDetails(): ContactDetailInterface[];
  get locations(): LocationInterface[];
  related<T extends ApiDataInterface = ApiDataInterface>(key: string): T | undefined;
  relatedMany<T extends ApiDataInterface = ApiDataInterface>(key: string): T[];
}
