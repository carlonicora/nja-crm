import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { AccountDTO } from "../../account/dtos/account.dto";
import { ContactDetailDataListDTO } from "../../contact-detail/dtos/contact-detail.dto";

import { personMeta } from "../entities/person.meta";

export class PersonAccountMetaDTO {
  @IsOptional()
  @IsString()
  role?: string;
}

export class PersonAccountRelationshipDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => AccountDTO)
  data: AccountDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => PersonAccountMetaDTO)
  meta?: PersonAccountMetaDTO;
}

export class PersonPutAttributesDTO {
  @IsOptional()
  @IsString()
  title?: string;

  @IsDefined()
  @IsNotEmpty()
  @IsString()
  first_name: string;

  @IsDefined()
  @IsNotEmpty()
  @IsString()
  last_name: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsString()
  department?: string;
}

export class PersonPutRelationshipsDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => PersonAccountRelationshipDTO)
  account: PersonAccountRelationshipDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => ContactDetailDataListDTO)
  contactdetails?: ContactDetailDataListDTO;
}

export class PersonPutDataDTO {
  @Equals(personMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PersonPutAttributesDTO)
  attributes: PersonPutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PersonPutRelationshipsDTO)
  relationships: PersonPutRelationshipsDTO;
}

export class PersonPutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PersonPutDataDTO)
  data: PersonPutDataDTO;
}
