import type { CrmModuleConfig } from "../../config/crm.config";
import { buildWriteDtos, type CrmWriteDtos } from "../../common/dtos";
import { personMeta } from "../entities/person.meta";
import { PersonPatchAttributesDTO, PersonPatchRelationshipsDTO } from "./person.patch.dto";
import { PersonPostAttributesDTO, PersonPostRelationshipsDTO } from "./person.post.dto";
import { PersonPutAttributesDTO, PersonPutRelationshipsDTO } from "./person.put.dto";

/** The person write bodies for one configuration: today's classes plus one property per configured link. */
export function buildPersonDtos(config: CrmModuleConfig): CrmWriteDtos {
  return buildWriteDtos(
    {
      meta: personMeta,
      name: "Person",
      post: { attributes: PersonPostAttributesDTO, relationships: PersonPostRelationshipsDTO },
      put: { attributes: PersonPutAttributesDTO, relationships: PersonPutRelationshipsDTO },
      patch: { attributes: PersonPatchAttributesDTO, relationships: PersonPatchRelationshipsDTO },
    },
    config.relationships?.person,
  );
}
