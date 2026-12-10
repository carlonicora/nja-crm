import { Type } from "class-transformer";
import { IsArray, IsDefined, IsString, IsUUID, ValidateNested } from "class-validator";

/**
 * Single item for batch add to contactdetails relationship
 */
export class AccountContactdetailsAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to contactdetails relationship
 * POST /account/:id/contact-detail
 */
export class AccountContactdetailsAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => AccountContactdetailsAddItemDTO)
  data: AccountContactdetailsAddItemDTO[];
}

/**
 * Single add to contactdetails relationship (no edge properties)
 * POST /account/:id/contact-detail/:contactDetailId
 */
export class AccountContactdetailsAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from contactdetails relationship
 */
export class AccountContactdetailsRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from contactdetails relationship
 * DELETE /account/:id/contact-detail
 */
export class AccountContactdetailsRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => AccountContactdetailsRemoveItemDTO)
  data: AccountContactdetailsRemoveItemDTO[];
}
