import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { accountMeta } from "../entities/account.meta";

export class AccountDTO {
  @Equals(accountMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class AccountDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => AccountDTO)
  data: AccountDTO;
}

export class AccountDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => AccountDTO)
  data: AccountDTO[];
}
