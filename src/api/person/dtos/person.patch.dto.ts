import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { AccountDTO } from "../../account/dtos/account.dto";
import { ContactDetailDataListDTO } from "../../contact-detail/dtos/contact-detail.dto";

import { personMeta } from "../entities/person.meta";

export class PersonPatchAccountMetaDTO {
  @IsOptional()
  @IsString()
  role?: string;
}

export class PersonPatchAccountRelationshipDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => AccountDTO)
  data?: AccountDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => PersonPatchAccountMetaDTO)
  meta?: PersonPatchAccountMetaDTO;
}

export class PersonPatchAttributesDTO {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  first_name?: string;

  @IsOptional()
  @IsString()
  last_name?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsString()
  department?: string;
}

export class PersonPatchRelationshipsDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => PersonPatchAccountRelationshipDTO)
  account?: PersonPatchAccountRelationshipDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => ContactDetailDataListDTO)
  contactdetails?: ContactDetailDataListDTO;
}

export class PersonPatchDataDTO {
  @Equals(personMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => PersonPatchAttributesDTO)
  attributes?: PersonPatchAttributesDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => PersonPatchRelationshipsDTO)
  relationships?: PersonPatchRelationshipsDTO;
}

export class PersonPatchDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PersonPatchDataDTO)
  data: PersonPatchDataDTO;
}
