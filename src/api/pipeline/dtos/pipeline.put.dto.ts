import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { pipelineMeta } from "../entities/pipeline.meta";

export class PipelinePutAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  currency?: string;
}

export class PipelinePutRelationshipsDTO {
  // No relationships (excluding contextKey relationships)
}

export class PipelinePutDataDTO {
  @Equals(pipelineMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelinePutAttributesDTO)
  attributes: PipelinePutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelinePutRelationshipsDTO)
  relationships: PipelinePutRelationshipsDTO;
}

export class PipelinePutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelinePutDataDTO)
  data: PipelinePutDataDTO;
}
