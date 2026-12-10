import { createJsonApiInclusion, ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { FileTextIcon } from "lucide-react";
import { CONTACT_DETAIL_ENDPOINT } from "../../shared/crm.endpoints";
import { CRM_MODULE_IDS } from "../../shared/crm.module.ids";
import { mergeCrmInclusions, type CrmModuleOptions } from "../config/crm.modules";
import { ContactDetail } from "./data/ContactDetail";

export const ContactDetailModule = (factory: ModuleFactory, options: CrmModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: options.name ?? CONTACT_DETAIL_ENDPOINT,
    model: ContactDetail,
    identifier: ["value"],
    moduleId: CRM_MODULE_IDS.ContactDetail,
    icon: options.icon ?? FileTextIcon,
    feature: options.feature,
    inclusions: mergeCrmInclusions(
      {
        lists: {
          fields: [
            createJsonApiInclusion("contact-details", [`value`, `contactDetailType`, `label`, `isPrimary`]),
            createJsonApiInclusion("users", [`name`, `avatar`]),
          ],
        },
      },
      options.inclusions,
    ),
  });
