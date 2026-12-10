import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export type ContactDetailInput = {
  id: string;
  value: string;
  contactDetailType: any;
  label?: string;
  isPrimary?: boolean;
  /** Configured links by key: an id, a list of ids, or null for an emptied to-one link (writes nothing). */
  related?: Record<string, string | string[] | null | undefined>;
};

export interface ContactDetailInterface extends ApiDataInterface {
  get value(): string;
  get contactDetailType(): any;
  get label(): string;
  get isPrimary(): boolean;
  related<T extends ApiDataInterface = ApiDataInterface>(key: string): T | undefined;
  relatedMany<T extends ApiDataInterface = ApiDataInterface>(key: string): T[];
}
