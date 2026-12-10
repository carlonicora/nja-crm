import { DataMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { LOCATION_ENDPOINT } from "../../../shared/crm.endpoints";

export const locationMeta: DataMeta = {
  type: "locations",
  endpoint: LOCATION_ENDPOINT,
  nodeName: "location",
  labelName: "Location",
};
