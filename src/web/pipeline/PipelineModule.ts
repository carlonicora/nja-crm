import { Pipeline } from "./data/Pipeline";
import { createJsonApiInclusion, ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { KanbanIcon } from "lucide-react";
import { CRM_MODULE_IDS } from "../../shared/crm.module.ids";
import { PIPELINE_ENDPOINT } from "../../shared/crm.endpoints";
import { mergeCrmInclusions, type CrmModuleOptions } from "../config/crm.modules";

export const PipelineModule = (factory: ModuleFactory, options: CrmModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: options.name ?? PIPELINE_ENDPOINT,
    model: Pipeline,
    moduleId: CRM_MODULE_IDS.Pipeline,
    icon: options.icon ?? KanbanIcon,
    feature: options.feature,
    inclusions: mergeCrmInclusions(
      {
        lists: {
          fields: [
            createJsonApiInclusion("pipelines", [`name`, `currency`]),
            createJsonApiInclusion("users", [`name`, `avatar`]),
            createJsonApiInclusion("pipeline-stages", [
              `name`,
              `percentage`,
              `is_won`,
              `is_lost`,
              `is_quoted`,
              `color`,
            ]),
          ],
        },
      },
      options.inclusions,
    ),
  });
