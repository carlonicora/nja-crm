import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsDefined, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";

/**
 * Edge property metadata for persons relationship
 */
export class OpportunityPersonsMetaDTO {
  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}

/**
 * Single item for batch add to persons relationship
 */
export class OpportunityPersonsAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => OpportunityPersonsMetaDTO)
  meta?: OpportunityPersonsMetaDTO;
}

/**
 * Batch add items to persons relationship
 * POST /opportunity/:id/person
 */
export class OpportunityPersonsAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => OpportunityPersonsAddItemDTO)
  data: OpportunityPersonsAddItemDTO[];
}

/**
 * Data for single add to persons relationship (id from URL)
 */
export class OpportunityPersonsAddSingleDataDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => OpportunityPersonsMetaDTO)
  meta?: OpportunityPersonsMetaDTO;
}

/**
 * Single add to persons relationship with optional edge properties
 * POST /opportunity/:id/person/:personId
 */
export class OpportunityPersonsAddSingleDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => OpportunityPersonsAddSingleDataDTO)
  data?: OpportunityPersonsAddSingleDataDTO;
}

/**
 * Single item for batch remove from persons relationship
 */
export class OpportunityPersonsRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from persons relationship
 * DELETE /opportunity/:id/person
 */
export class OpportunityPersonsRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => OpportunityPersonsRemoveItemDTO)
  data: OpportunityPersonsRemoveItemDTO[];
}
