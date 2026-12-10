import { Type } from "class-transformer";
import { IsArray, IsDefined, IsString, IsUUID, ValidateNested } from "class-validator";

/**
 * Single item for batch add to contactdetails relationship
 */
export class PersonContactdetailsAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to contactdetails relationship
 * POST /person/:id/contact-detail
 */
export class PersonContactdetailsAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => PersonContactdetailsAddItemDTO)
  data: PersonContactdetailsAddItemDTO[];
}

/**
 * Single add to contactdetails relationship (no edge properties)
 * POST /person/:id/contact-detail/:contactDetailId
 */
export class PersonContactdetailsAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from contactdetails relationship
 */
export class PersonContactdetailsRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from contactdetails relationship
 * DELETE /person/:id/contact-detail
 */
export class PersonContactdetailsRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => PersonContactdetailsRemoveItemDTO)
  data: PersonContactdetailsRemoveItemDTO[];
}
