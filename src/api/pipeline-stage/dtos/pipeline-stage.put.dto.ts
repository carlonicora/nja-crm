import { Type } from "class-transformer";
import {
  Equals,
  IsBoolean,
  IsDefined,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from "class-validator";
import { PipelineDataDTO } from "../../pipeline/dtos/pipeline.dto";

import { pipelineStageMeta } from "../entities/pipeline-stage.meta";

export class PipelineStagePutAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsDefined()
  @IsNotEmpty()
  @IsNumber()
  percentage: number;

  @IsOptional()
  @IsBoolean()
  is_won?: boolean;

  @IsOptional()
  @IsBoolean()
  is_lost?: boolean;

  @IsOptional()
  @IsBoolean()
  is_quoted?: boolean;

  @IsOptional()
  @IsString()
  color?: string;
}

export class PipelineStagePutRelationshipsDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => PipelineDataDTO)
  pipeline: PipelineDataDTO;
}

export class PipelineStagePutDataDTO {
  @Equals(pipelineStageMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelineStagePutAttributesDTO)
  attributes: PipelineStagePutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelineStagePutRelationshipsDTO)
  relationships: PipelineStagePutRelationshipsDTO;
}

export class PipelineStagePutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PipelineStagePutDataDTO)
  data: PipelineStagePutDataDTO;
}
