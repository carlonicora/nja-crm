import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { pipelineMeta } from "../entities/pipeline.meta";

export class PipelinePostAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  currency?: string;
}

export class PipelinePostRelationshipsDTO {
  // No relationships (excluding contextKey relationships)
}

export class PipelinePostDataDTO {
  @Equals(pipelineMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelinePostAttributesDTO)
  attributes: PipelinePostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelinePostRelationshipsDTO)
  relationships: PipelinePostRelationshipsDTO;
}

export class PipelinePostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelinePostDataDTO)
  data: PipelinePostDataDTO;
}
