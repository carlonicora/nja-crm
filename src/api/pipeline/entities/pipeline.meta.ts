import { DataMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { PIPELINE_ENDPOINT } from "../../../shared/crm.endpoints";

export const pipelineMeta: DataMeta = {
  type: "pipelines",
  endpoint: PIPELINE_ENDPOINT,
  nodeName: "pipeline",
  labelName: "Pipeline",
};
