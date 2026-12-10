import { PipelineInterface } from "../../pipeline/data/PipelineInterface";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export type PipelineStageInput = {
  id: string;
  name: string;
  percentage: number;
  is_won?: boolean;
  is_lost?: boolean;
  is_quoted?: boolean;
  color?: string;
  pipelineId: string;
  related?: Record<string, string | string[] | null | undefined>;
};

export interface PipelineStageInterface extends ApiDataInterface {
  get name(): string;
  get percentage(): number;
  get is_won(): boolean;
  get is_lost(): boolean;
  get is_quoted(): boolean;
  get color(): string;
  get pipeline(): PipelineInterface;
  related<T extends ApiDataInterface = ApiDataInterface>(key: string): T | undefined;
  relatedMany<T extends ApiDataInterface = ApiDataInterface>(key: string): T[];
}
