import { AccountStatusOptions, type AccountStatus } from "../../../shared";
import { Type } from "class-transformer";
import {
  Equals,
  IsArray,
  IsDefined,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from "class-validator";
import { ContactDetailDataListDTO } from "../../contact-detail/dtos/contact-detail.dto";

import { accountMeta } from "../entities/account.meta";

export class AccountPostAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsString()
  legal_address?: string;

  @IsOptional()
  @IsString()
  street_number?: string;

  @IsOptional()
  @IsString()
  street?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  province?: string;

  @IsOptional()
  @IsString()
  region?: string;

  @IsOptional()
  @IsString()
  postcode?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  country_code?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  account_types?: string[];

  // "" clears the status (the account editor and the inline status select both send it).
  @IsOptional()
  @IsIn([...AccountStatusOptions, ""])
  status?: AccountStatus | "";

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsNumber()
  default_payment_terms?: number;

  @IsOptional()
  @IsString()
  base_currency?: string;
}

export class AccountPostRelationshipsDTO {
  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => ContactDetailDataListDTO)
  contactdetails?: ContactDetailDataListDTO;
}

export class AccountPostDataDTO {
  @Equals(accountMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => AccountPostAttributesDTO)
  attributes: AccountPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => AccountPostRelationshipsDTO)
  relationships: AccountPostRelationshipsDTO;
}

export class AccountPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => AccountPostDataDTO)
  data: AccountPostDataDTO;
}
