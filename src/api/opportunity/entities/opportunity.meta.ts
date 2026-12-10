import { DataMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { OPPORTUNITY_ENDPOINT } from "../../../shared/crm.endpoints";

export const opportunityMeta: DataMeta = {
  type: "opportunities",
  endpoint: OPPORTUNITY_ENDPOINT,
  nodeName: "opportunity",
  labelName: "Opportunity",
};
