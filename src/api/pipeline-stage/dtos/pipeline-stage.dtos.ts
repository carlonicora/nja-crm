import { buildWriteDtos, type CrmWriteDtos } from "../../common/dtos";
import type { CrmModuleConfig } from "../../config/crm.config";
import { pipelineStageMeta } from "../entities/pipeline-stage.meta";
import { PipelineStagePostAttributesDTO, PipelineStagePostRelationshipsDTO } from "./pipeline-stage.post.dto";
import { PipelineStagePutAttributesDTO, PipelineStagePutRelationshipsDTO } from "./pipeline-stage.put.dto";

/** The PipelineStage write bodies (POST, PUT) for one configuration: today's classes plus the configured links. */
export function buildPipelineStageDtos(config: CrmModuleConfig): CrmWriteDtos {
  return buildWriteDtos(
    {
      meta: pipelineStageMeta,
      name: "PipelineStage",
      post: { attributes: PipelineStagePostAttributesDTO, relationships: PipelineStagePostRelationshipsDTO },
      put: { attributes: PipelineStagePutAttributesDTO, relationships: PipelineStagePutRelationshipsDTO },
    },
    config.relationships?.pipelineStage,
  );
}
