import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { locationMeta } from "../entities/location.meta";

export class LocationDTO {
  @Equals(locationMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class LocationDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => LocationDTO)
  data: LocationDTO;
}

export class LocationDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => LocationDTO)
  data: LocationDTO[];
}
