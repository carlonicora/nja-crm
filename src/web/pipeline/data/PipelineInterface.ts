import { PipelineStageInterface } from "../../pipeline-stage/data/PipelineStageInterface";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export type PipelineInput = {
  id: string;
  name: string;
  currency?: string;
  related?: Record<string, string | string[] | null | undefined>;
};

export interface PipelineInterface extends ApiDataInterface {
  get name(): string;
  get currency(): string;
  get pipelineStages(): PipelineStageInterface[];
  related<T extends ApiDataInterface = ApiDataInterface>(key: string): T | undefined;
  relatedMany<T extends ApiDataInterface = ApiDataInterface>(key: string): T[];
}
