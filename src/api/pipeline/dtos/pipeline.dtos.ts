import { buildWriteDtos, type CrmWriteDtos } from "../../common/dtos";
import type { CrmModuleConfig } from "../../config/crm.config";
import { pipelineMeta } from "../entities/pipeline.meta";
import { PipelinePostAttributesDTO, PipelinePostRelationshipsDTO } from "./pipeline.post.dto";
import { PipelinePutAttributesDTO, PipelinePutRelationshipsDTO } from "./pipeline.put.dto";

/** The Pipeline write bodies (POST, PUT) for one configuration: today's classes plus the configured links. */
export function buildPipelineDtos(config: CrmModuleConfig): CrmWriteDtos {
  return buildWriteDtos(
    {
      meta: pipelineMeta,
      name: "Pipeline",
      post: { attributes: PipelinePostAttributesDTO, relationships: PipelinePostRelationshipsDTO },
      put: { attributes: PipelinePutAttributesDTO, relationships: PipelinePutRelationshipsDTO },
    },
    config.relationships?.pipeline,
  );
}
