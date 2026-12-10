import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { personMeta } from "../entities/person.meta";

export class PersonDTO {
  @Equals(personMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class PersonDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PersonDTO)
  data: PersonDTO;
}

export class PersonDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => PersonDTO)
  data: PersonDTO[];
}
