import { DataMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { PIPELINE_STAGE_ENDPOINT } from "../../../shared/crm.endpoints";

export const pipelineStageMeta: DataMeta = {
  type: "pipeline-stages",
  endpoint: PIPELINE_STAGE_ENDPOINT,
  nodeName: "pipelineStage",
  labelName: "PipelineStage",
};
