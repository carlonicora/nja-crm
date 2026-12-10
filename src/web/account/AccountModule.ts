import { createJsonApiInclusion, ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { BuildingIcon } from "lucide-react";
import { ACCOUNT_ENDPOINT } from "../../shared/crm.endpoints";
import { CRM_MODULE_IDS } from "../../shared/crm.module.ids";
import { mergeCrmInclusions, type CrmModuleOptions } from "../config/crm.modules";
import { Account } from "./data/Account";

export const AccountModule = (factory: ModuleFactory, options: CrmModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: options.name ?? ACCOUNT_ENDPOINT,
    model: Account,
    moduleId: CRM_MODULE_IDS.Account,
    icon: options.icon ?? BuildingIcon,
    feature: options.feature,
    inclusions: mergeCrmInclusions(
      {
        lists: {
          fields: [
            createJsonApiInclusion("accounts", [
              `name`,
              `description`,
              `website`,
              `legal_address`,
              `image`,
              `account_types`,
              `industry`,
              `default_payment_terms`,
              `base_currency`,
              `status`,
            ]),
            createJsonApiInclusion("users", [`name`, `avatar`]),
          ],
        },
      },
      options.inclusions,
    ),
  });
