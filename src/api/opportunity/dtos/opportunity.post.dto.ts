import { Type } from "class-transformer";
import {
  Equals,
  IsBoolean,
  IsDateString,
  IsDefined,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
  IsArray,
} from "class-validator";
import { AccountDataDTO } from "../../account/dtos/account.dto";
import { PipelineStageDataDTO } from "../../pipeline-stage/dtos/pipeline-stage.dto";

import { opportunityMeta } from "../entities/opportunity.meta";

export class OpportunityPersonsMetaDTO {
  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}

export class OpportunityPersonsItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => OpportunityPersonsMetaDTO)
  meta?: OpportunityPersonsMetaDTO;
}

export class OpportunityPostAttributesDTO {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsNumber()
  value?: number;

  @IsOptional()
  @IsDateString()
  expected_close_date?: string;

  @IsOptional()
  @IsDateString()
  closed_date?: string;

  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class OpportunityPersonsDataDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => OpportunityPersonsItemDTO)
  data: OpportunityPersonsItemDTO[];
}

export class OpportunityPostRelationshipsDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => AccountDataDTO)
  account: AccountDataDTO;

  @ValidateNested()
  @IsDefined()
  @Type(() => OpportunityPersonsDataDTO)
  persons: OpportunityPersonsDataDTO;

  @ValidateNested()
  @IsDefined()
  @Type(() => PipelineStageDataDTO)
  pipelinestage: PipelineStageDataDTO;
}

export class OpportunityPostDataDTO {
  @Equals(opportunityMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => OpportunityPostAttributesDTO)
  attributes: OpportunityPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => OpportunityPostRelationshipsDTO)
  relationships: OpportunityPostRelationshipsDTO;
}

export class OpportunityPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => OpportunityPostDataDTO)
  data: OpportunityPostDataDTO;
}
