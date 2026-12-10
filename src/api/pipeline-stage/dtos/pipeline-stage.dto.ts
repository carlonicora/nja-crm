import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsNumber, IsOptional, IsUUID, ValidateNested } from "class-validator";
import { pipelineStageMeta } from "../entities/pipeline-stage.meta";

export class PipelineStagePositionMetaDTO {
  @IsOptional()
  @IsNumber()
  position?: number;
}

export class PipelineStageDTO {
  @Equals(pipelineStageMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => PipelineStagePositionMetaDTO)
  meta?: PipelineStagePositionMetaDTO;
}

export class PipelineStageDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelineStageDTO)
  data: PipelineStageDTO;
}

export class PipelineStageDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => PipelineStageDTO)
  data: PipelineStageDTO[];
}
