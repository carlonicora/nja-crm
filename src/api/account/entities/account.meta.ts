import { DataMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { ACCOUNT_ENDPOINT } from "../../../shared/crm.endpoints";

export const accountMeta: DataMeta = {
  type: "accounts",
  endpoint: ACCOUNT_ENDPOINT,
  nodeName: "account",
  labelName: "Account",
};
