import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { AccountDTO } from "../../account/dtos/account.dto";
import { ContactDetailDataListDTO } from "../../contact-detail/dtos/contact-detail.dto";
import { LocationDataListDTO } from "../../location/dtos/location.dto";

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

export class PersonPostAttributesDTO {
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

export class PersonPostRelationshipsDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => PersonAccountRelationshipDTO)
  account: PersonAccountRelationshipDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => ContactDetailDataListDTO)
  contactdetails?: ContactDetailDataListDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => LocationDataListDTO)
  locations?: LocationDataListDTO;
}

export class PersonPostDataDTO {
  @Equals(personMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PersonPostAttributesDTO)
  attributes: PersonPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PersonPostRelationshipsDTO)
  relationships: PersonPostRelationshipsDTO;
}

export class PersonPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PersonPostDataDTO)
  data: PersonPostDataDTO;
}
