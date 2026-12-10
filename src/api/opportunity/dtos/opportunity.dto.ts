import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { opportunityMeta } from "../entities/opportunity.meta";

export class OpportunityDTO {
  @Equals(opportunityMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class OpportunityDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => OpportunityDTO)
  data: OpportunityDTO;
}

export class OpportunityDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => OpportunityDTO)
  data: OpportunityDTO[];
}
