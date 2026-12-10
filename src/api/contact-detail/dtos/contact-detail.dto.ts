import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { contactDetailMeta } from "../entities/contact-detail.meta";

export class ContactDetailDTO {
  @Equals(contactDetailMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class ContactDetailDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ContactDetailDTO)
  data: ContactDetailDTO;
}

export class ContactDetailDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => ContactDetailDTO)
  data: ContactDetailDTO[];
}
