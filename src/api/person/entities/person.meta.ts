import { DataMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { PERSON_ENDPOINT } from "../../../shared/crm.endpoints";

export const personMeta: DataMeta = {
  type: "persons",
  endpoint: PERSON_ENDPOINT,
  nodeName: "person",
  labelName: "Person",
};
