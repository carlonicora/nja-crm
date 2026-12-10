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

export class ContactDetailPostAttributesDTO {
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

export class ContactDetailPostRelationshipsDTO {
  // No relationships (excluding contextKey relationships)
}

export class ContactDetailPostDataDTO {
  @Equals(contactDetailMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ContactDetailPostAttributesDTO)
  attributes: ContactDetailPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ContactDetailPostRelationshipsDTO)
  relationships: ContactDetailPostRelationshipsDTO;
}

export class ContactDetailPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ContactDetailPostDataDTO)
  data: ContactDetailPostDataDTO;
}
