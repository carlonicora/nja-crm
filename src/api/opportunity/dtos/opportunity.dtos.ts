import { buildWriteDtos, type CrmWriteDtos } from "../../common/dtos";
import type { CrmModuleConfig } from "../../config/crm.config";
import { opportunityMeta } from "../entities/opportunity.meta";
import { OpportunityPatchAttributesDTO, OpportunityPatchRelationshipsDTO } from "./opportunity.patch.dto";
import { OpportunityPostAttributesDTO, OpportunityPostRelationshipsDTO } from "./opportunity.post.dto";
import { OpportunityPutAttributesDTO, OpportunityPutRelationshipsDTO } from "./opportunity.put.dto";

/** The Opportunity write bodies (POST, PUT, PATCH) for one configuration: today's classes plus the configured links. */
export function buildOpportunityDtos(config: CrmModuleConfig): CrmWriteDtos {
  return buildWriteDtos(
    {
      meta: opportunityMeta,
      name: "Opportunity",
      post: { attributes: OpportunityPostAttributesDTO, relationships: OpportunityPostRelationshipsDTO },
      put: { attributes: OpportunityPutAttributesDTO, relationships: OpportunityPutRelationshipsDTO },
      patch: { attributes: OpportunityPatchAttributesDTO, relationships: OpportunityPatchRelationshipsDTO },
    },
    config.relationships?.opportunity,
  );
}
