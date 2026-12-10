import type { CrmModuleConfig } from "../../config/crm.config";
import { buildWriteDtos, type CrmWriteDtos } from "../../common/dtos";
import { locationMeta } from "../entities/location.meta";
import { LocationPatchAttributesDTO, LocationPatchRelationshipsDTO } from "./location.patch.dto";
import { LocationPostAttributesDTO, LocationPostRelationshipsDTO } from "./location.post.dto";
import { LocationPutAttributesDTO, LocationPutRelationshipsDTO } from "./location.put.dto";

/** The location write bodies for one configuration: today's classes plus one property per configured link. */
export function buildLocationDtos(config: CrmModuleConfig): CrmWriteDtos {
  return buildWriteDtos(
    {
      meta: locationMeta,
      name: "Location",
      post: { attributes: LocationPostAttributesDTO, relationships: LocationPostRelationshipsDTO },
      put: { attributes: LocationPutAttributesDTO, relationships: LocationPutRelationshipsDTO },
      patch: { attributes: LocationPatchAttributesDTO, relationships: LocationPatchRelationshipsDTO },
    },
    config.relationships?.location,
  );
}
