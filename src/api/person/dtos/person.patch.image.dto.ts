import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { personMeta } from "../entities/person.meta";

export class PersonPatchImageAttributesDTO {
  @IsDefined()
  @IsString()
  image: string;
}

export class PersonPatchImageDataDTO {
  @Equals(personMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => PersonPatchImageAttributesDTO)
  attributes: PersonPatchImageAttributesDTO;
}

export class PersonPatchImageDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => PersonPatchImageDataDTO)
  data: PersonPatchImageDataDTO;
}
