import type { CrmModuleConfig } from "../../config/crm.config";
import { buildWriteDtos, type CrmWriteDtos } from "../../common/dtos";
import { accountMeta } from "../entities/account.meta";
import { AccountPatchAttributesDTO, AccountPatchRelationshipsDTO } from "./account.patch.dto";
import { AccountPostAttributesDTO, AccountPostRelationshipsDTO } from "./account.post.dto";
import { AccountPutAttributesDTO, AccountPutRelationshipsDTO } from "./account.put.dto";

/** The account write bodies for one configuration: today's classes plus one property per configured link. */
export function buildAccountDtos(config: CrmModuleConfig): CrmWriteDtos {
  return buildWriteDtos(
    {
      meta: accountMeta,
      name: "Account",
      post: { attributes: AccountPostAttributesDTO, relationships: AccountPostRelationshipsDTO },
      put: { attributes: AccountPutAttributesDTO, relationships: AccountPutRelationshipsDTO },
      patch: { attributes: AccountPatchAttributesDTO, relationships: AccountPatchRelationshipsDTO },
    },
    config.relationships?.account,
  );
}
