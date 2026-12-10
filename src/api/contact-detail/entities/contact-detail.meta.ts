import { DataMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { CONTACT_DETAIL_ENDPOINT } from "../../../shared/crm.endpoints";

export const contactDetailMeta: DataMeta = {
  type: "contact-details",
  endpoint: CONTACT_DETAIL_ENDPOINT,
  nodeName: "contactDetail",
  labelName: "ContactDetail",
};
