"use client";

import { OpportunityContent } from "../details/OpportunityContent";
import { useOpportunityContext } from "../../contexts/OpportunityContext";
import { OpportunityInterface } from "../../data/OpportunityInterface";
import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { CrmModules } from "../../../crm.registry";
import { getCrmUiConfig, type CrmTranslate } from "../../../config/crm.ui.config";

type OpportunityContainerProps = {
  opportunity: OpportunityInterface;
};

function OpportunityContainerInternal({ opportunity }: OpportunityContainerProps) {
  const t = useTranslations();
  const configuredTabs = getCrmUiConfig().opportunity?.tabs ?? [];

  const tabs: Tab[] = [
    {
      label: t("ui.labels.details"),
      content: <OpportunityContent opportunity={opportunity} />,
    },
    ...configuredTabs
      .filter((tab) => !tab.visible || tab.visible(opportunity))
      .map((tab) => ({
        sectionKey: tab.key,
        label: tab.label(t as CrmTranslate),
        content: tab.content(opportunity),
        modules: tab.modules,
        action: tab.action,
      })),
  ];

  return <RoundPageContainer module={CrmModules.Opportunity} id={opportunity.id} tabs={tabs} />;
}

export default function OpportunityContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { opportunity } = useOpportunityContext();

  if (!opportunity) return null;
  if (!hasPermissionToModule({ module: CrmModules.Opportunity, action: Action.Read, data: opportunity })) return null;

  return <OpportunityContainerInternal opportunity={opportunity} />;
}
