import type { CrmModuleConfig } from "../../config/crm.config";
import { buildWriteDtos, type CrmWriteDtos } from "../../common/dtos";
import { contactDetailMeta } from "../entities/contact-detail.meta";
import { ContactDetailPostAttributesDTO, ContactDetailPostRelationshipsDTO } from "./contact-detail.post.dto";
import { ContactDetailPutAttributesDTO, ContactDetailPutRelationshipsDTO } from "./contact-detail.put.dto";

/** The contact detail write bodies for one configuration: today's classes plus one property per configured link. */
export function buildContactDetailDtos(config: CrmModuleConfig): CrmWriteDtos {
  return buildWriteDtos(
    {
      meta: contactDetailMeta,
      name: "ContactDetail",
      post: { attributes: ContactDetailPostAttributesDTO, relationships: ContactDetailPostRelationshipsDTO },
      put: { attributes: ContactDetailPutAttributesDTO, relationships: ContactDetailPutRelationshipsDTO },
    },
    config.relationships?.contactDetail,
  );
}
