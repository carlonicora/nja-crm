import {
  AccountModule,
  ContactDetailModule,
  LocationModule,
  OpportunityModule,
  PersonModule,
  PipelineModule,
  PipelineStageModule,
} from "@carlonicora/nja-crm/web/core";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { HandCoinsIcon } from "lucide-react";
import { moduleFactory } from "@/config/moduleFactory";

const CRM_FEATURE_ID = "0c6d2b4e-5a1f-4f3e-9c8b-7d6e5f4a3b2c";

// Spread into the object your bootstrapper registers, under exactly these seven keys.
export const crmModules = {
  Account: AccountModule(moduleFactory, { feature: CRM_FEATURE_ID, pageUrl: "/accounts" }),
  ContactDetail: ContactDetailModule(moduleFactory, { feature: CRM_FEATURE_ID }),
  Location: LocationModule(moduleFactory, { feature: CRM_FEATURE_ID }),
  Opportunity: OpportunityModule(moduleFactory, { feature: CRM_FEATURE_ID, pageUrl: "/opportunities" }),
  Person: PersonModule(moduleFactory, { feature: CRM_FEATURE_ID, pageUrl: "/persons" }),
  Pipeline: PipelineModule(moduleFactory, { feature: CRM_FEATURE_ID, pageUrl: "/pipelines" }),
  PipelineStage: PipelineStageModule(moduleFactory, { feature: CRM_FEATURE_ID }),
};

// A second section on the account model, with its own name, page and icon, that also reads
// the linked projects in its lists.
export const appModules = {
  Sponsor: AccountModule(moduleFactory, {
    feature: CRM_FEATURE_ID,
    name: "sponsors",
    pageUrl: "/sponsors",
    icon: HandCoinsIcon,
    inclusions: {
      lists: {
        fields: [
          createJsonApiInclusion("accounts", [`name`, `image`, `status`]),
          createJsonApiInclusion("projects", [`name`]),
        ],
      },
    },
  }),
};
