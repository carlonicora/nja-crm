"use client";

import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { CrmModules } from "../../../crm.registry";
import OpportunityList from "../../../opportunity/components/lists/OpportunityList";
import { usePersonContext } from "../../contexts/PersonContext";
import { PersonInterface } from "../../data/PersonInterface";
import { PersonContent } from "../details/PersonContent";

type PersonContainerProps = {
  person: PersonInterface;
};

function PersonContainerInternal({ person }: PersonContainerProps) {
  const t = useTranslations();
  const tabs: Tab[] = [
    {
      label: t("ui.labels.details"),
      content: <PersonContent person={person} />,
    },
    {
      key: CrmModules.Opportunity,
      label: t(`entities.opportunities`, { count: 2 }),
      content: <OpportunityList person={person} />,
    },
    ...(getCrmUiConfig().person?.tabs ?? [])
      .filter((tab) => tab.visible?.(person) ?? true)
      .map((tab) => ({
        sectionKey: tab.key,
        label: tab.label(t),
        content: tab.content(person),
        modules: tab.modules,
        action: tab.action,
      })),
  ];

  return <RoundPageContainer module={CrmModules.Person} id={person.id} tabs={tabs} />;
}

export default function PersonContainer() {
  const { person } = usePersonContext();
  if (!person) return null;

  return <PersonContainerInternal person={person} />;
}
