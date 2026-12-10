import { PipelineStage } from "./data/PipelineStage";
import { createJsonApiInclusion, ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { CRM_MODULE_IDS } from "../../shared/crm.module.ids";
import { PIPELINE_STAGE_ENDPOINT } from "../../shared/crm.endpoints";
import { mergeCrmInclusions, type CrmModuleOptions } from "../config/crm.modules";

export const PipelineStageModule = (factory: ModuleFactory, options: CrmModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: options.name ?? PIPELINE_STAGE_ENDPOINT,
    model: PipelineStage,
    moduleId: CRM_MODULE_IDS.PipelineStage,
    icon: options.icon,
    feature: options.feature,
    inclusions: mergeCrmInclusions(
      {
        lists: {
          fields: [
            createJsonApiInclusion("pipeline-stages", [
              `name`,
              `percentage`,
              `is_won`,
              `is_lost`,
              `is_quoted`,
              `color`,
            ]),
            createJsonApiInclusion("users", [`name`, `avatar`]),
          ],
        },
      },
      options.inclusions,
    ),
  });
