import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { pipelineMeta } from "../entities/pipeline.meta";

export class PipelineDTO {
  @Equals(pipelineMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class PipelineDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelineDTO)
  data: PipelineDTO;
}

export class PipelineDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => PipelineDTO)
  data: PipelineDTO[];
}
