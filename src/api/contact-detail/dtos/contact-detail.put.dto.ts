import { Type } from "class-transformer";
import {
  Equals,
  IsArray,
  IsBoolean,
  IsDefined,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from "class-validator";
import { contactDetailMeta } from "../entities/contact-detail.meta";

export class ContactDetailPutAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  value: string;

  @IsDefined()
  @IsArray()
  @IsString({ each: true })
  contactDetailType: string[];

  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class ContactDetailPutRelationshipsDTO {
  // No relationships (excluding contextKey relationships)
}

export class ContactDetailPutDataDTO {
  @Equals(contactDetailMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ContactDetailPutAttributesDTO)
  attributes: ContactDetailPutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ContactDetailPutRelationshipsDTO)
  relationships: ContactDetailPutRelationshipsDTO;
}

export class ContactDetailPutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ContactDetailPutDataDTO)
  data: ContactDetailPutDataDTO;
}
