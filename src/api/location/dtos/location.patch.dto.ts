import { Type } from "class-transformer";
import { Equals, IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { AccountDataDTO } from "../../account/dtos/account.dto";
import { PersonDataDTO } from "../../person/dtos/person.dto";

import { locationMeta } from "../entities/location.meta";

export class LocationPatchAttributesDTO {
  @IsOptional()
  @IsString()
  address?: string;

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

export class LocationPatchRelationshipsDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => AccountDataDTO)
  account?: AccountDataDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => PersonDataDTO)
  person?: PersonDataDTO;
}

export class LocationPatchDataDTO {
  @Equals(locationMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => LocationPatchAttributesDTO)
  attributes?: LocationPatchAttributesDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => LocationPatchRelationshipsDTO)
  relationships?: LocationPatchRelationshipsDTO;
}

export class LocationPatchDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => LocationPatchDataDTO)
  data: LocationPatchDataDTO;
}
