import { Opportunity } from "./data/Opportunity";
import { createJsonApiInclusion, ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { TargetIcon } from "lucide-react";
import { CRM_MODULE_IDS } from "../../shared/crm.module.ids";
import { OPPORTUNITY_ENDPOINT } from "../../shared/crm.endpoints";
import { mergeCrmInclusions, type CrmModuleOptions } from "../config/crm.modules";

export const OpportunityModule = (factory: ModuleFactory, options: CrmModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: options.name ?? OPPORTUNITY_ENDPOINT,
    model: Opportunity,
    moduleId: CRM_MODULE_IDS.Opportunity,
    icon: options.icon ?? TargetIcon,
    feature: options.feature,
    inclusions: mergeCrmInclusions(
      {
        lists: {
          fields: [
            createJsonApiInclusion("opportunities", [
              `name`,
              `value`,
              `effective_value`,
              `expected_close_date`,
              `closed_date`,
              `source`,
              `notes`,
            ]),
            createJsonApiInclusion("users", [`name`, `avatar`]),
            createJsonApiInclusion("accounts", [`name`, `image`]),
            createJsonApiInclusion("pipeline-stages", [
              `name`,
              `color`,
              `percentage`,
              `is_won`,
              `is_lost`,
              `is_quoted`,
            ]),
            createJsonApiInclusion("pipelines", [`name`, `currency`]),
          ],
        },
      },
      options.inclusions,
    ),
  });
