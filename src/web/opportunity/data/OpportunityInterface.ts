import { AccountInterface } from "../../account/data/AccountInterface";
import { PersonInterface } from "../../person/data/PersonInterface";
import { PipelineStageInterface } from "../../pipeline-stage/data/PipelineStageInterface";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export interface PersonRelationshipMeta {
  is_primary?: boolean;
}

export interface PipelineStageRelationshipMeta {
  position?: number;
}

export type OpportunityInput = {
  id: string;
  name?: string;
  /** In cents. null clears the stored value; undefined leaves it out of the body. */
  value?: number | null;
  expected_close_date?: Date;
  closed_date?: Date;
  source?: string;
  notes?: any;
  accountId: string;
  personIds?: string[];
  personMeta?: { id: string; is_primary?: boolean }[];
  pipelineStageId: string;
  position?: number;
  related?: Record<string, string | string[] | null | undefined>;
};

export interface OpportunityInterface extends ApiDataInterface {
  get name(): string;
  get value(): number | undefined;
  get effective_value(): number | undefined;
  get expected_close_date(): Date | undefined;
  get closed_date(): Date | undefined;
  get source(): string;
  get notes(): any;
  get account(): AccountInterface;
  get persons(): (PersonInterface & PersonRelationshipMeta)[];
  get pipelineStage(): PipelineStageInterface & PipelineStageRelationshipMeta;
  related<T extends ApiDataInterface = ApiDataInterface>(key: string): T | undefined;
  relatedMany<T extends ApiDataInterface = ApiDataInterface>(key: string): T[];
}
