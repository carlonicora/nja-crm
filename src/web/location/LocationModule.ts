import { createJsonApiInclusion, ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { FileTextIcon } from "lucide-react";
import { LOCATION_ENDPOINT } from "../../shared/crm.endpoints";
import { CRM_MODULE_IDS } from "../../shared/crm.module.ids";
import { mergeCrmInclusions, type CrmModuleOptions } from "../config/crm.modules";
import { Location } from "./data/Location";

export const LocationModule = (factory: ModuleFactory, options: CrmModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: options.name ?? LOCATION_ENDPOINT,
    model: Location,
    identifier: ["address"],
    moduleId: CRM_MODULE_IDS.Location,
    icon: options.icon ?? FileTextIcon,
    feature: options.feature,
    inclusions: mergeCrmInclusions(
      {
        lists: {
          fields: [
            createJsonApiInclusion("locations", [
              `address`,
              `description`,
              `geolocation`,
              `is_primary`,
              `street_number`,
              `street`,
              `city`,
              `province`,
              `region`,
              `postcode`,
              `country`,
              `country_code`,
            ]),
            createJsonApiInclusion("users", [`name`, `avatar`]),
          ],
        },
      },
      options.inclusions,
    ),
  });
