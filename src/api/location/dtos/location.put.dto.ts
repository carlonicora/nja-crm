import { Type } from "class-transformer";
import {
  Equals,
  IsBoolean,
  IsDefined,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from "class-validator";
import { AccountDataDTO } from "../../account/dtos/account.dto";
import { PersonDataDTO } from "../../person/dtos/person.dto";

import { locationMeta } from "../entities/location.meta";

export class LocationPutAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  address: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  geolocation?: string;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;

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
}

export class LocationPutRelationshipsDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => AccountDataDTO)
  account?: AccountDataDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => PersonDataDTO)
  person?: PersonDataDTO;
}

export class LocationPutDataDTO {
  @Equals(locationMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => LocationPutAttributesDTO)
  attributes: LocationPutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => LocationPutRelationshipsDTO)
  relationships: LocationPutRelationshipsDTO;
}

export class LocationPutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => LocationPutDataDTO)
  data: LocationPutDataDTO;
}
