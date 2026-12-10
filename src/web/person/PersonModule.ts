import { createJsonApiInclusion, ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { UserIcon } from "lucide-react";
import { PERSON_ENDPOINT } from "../../shared/crm.endpoints";
import { CRM_MODULE_IDS } from "../../shared/crm.module.ids";
import { mergeCrmInclusions, type CrmModuleOptions } from "../config/crm.modules";
import { Person } from "./data/Person";

export const PersonModule = (factory: ModuleFactory, options: CrmModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: options.name ?? PERSON_ENDPOINT,
    model: Person,
    identifier: ["first_name", "last_name"],
    moduleId: CRM_MODULE_IDS.Person,
    icon: options.icon ?? UserIcon,
    feature: options.feature,
    inclusions: mergeCrmInclusions(
      {
        lists: {
          fields: [
            createJsonApiInclusion("persons", [`title`, `first_name`, `last_name`, `image`, `department`]),
            createJsonApiInclusion("accounts", [`name`]),
            createJsonApiInclusion("users", [`name`, `avatar`]),
            createJsonApiInclusion("contactdetails", ["value", "contactDetailType", "isPrimary"]),
          ],
        },
      },
      options.inclusions,
    ),
  });
