import { Type } from "class-transformer";
import {
  Equals,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from "class-validator";
import { AccountDataDTO } from "../../account/dtos/account.dto";
import { PipelineStageDataDTO } from "../../pipeline-stage/dtos/pipeline-stage.dto";

import { opportunityMeta } from "../entities/opportunity.meta";
import { OpportunityPersonsDataDTO } from "./opportunity.put.dto";

export class OpportunityPatchAttributesDTO {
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

export class OpportunityPatchRelationshipsDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => AccountDataDTO)
  account?: AccountDataDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => OpportunityPersonsDataDTO)
  persons?: OpportunityPersonsDataDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => PipelineStageDataDTO)
  pipelinestage?: PipelineStageDataDTO;
}

export class OpportunityPatchDataDTO {
  @Equals(opportunityMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => OpportunityPatchAttributesDTO)
  attributes?: OpportunityPatchAttributesDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => OpportunityPatchRelationshipsDTO)
  relationships?: OpportunityPatchRelationshipsDTO;
}

export class OpportunityPatchDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => OpportunityPatchDataDTO)
  data: OpportunityPatchDataDTO;
}
