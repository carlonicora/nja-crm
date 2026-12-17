"use client";

import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { CrmModules } from "../../../crm.registry";
import OpportunityList from "../../../opportunity/components/lists/OpportunityList";
import PersonList from "../../../person/components/lists/PersonList";
import { useAccountContext } from "../../contexts/AccountContext";
import { AccountInterface } from "../../data/AccountInterface";
import { AccountContent } from "../details/AccountContent";

type AccountContainerProps = {
  account: AccountInterface;
};

function AccountContainerInternal({ account }: AccountContainerProps) {
  const t = useTranslations();

  const tabs: Tab[] = [
    {
      label: t("ui.labels.details"),
      content: <AccountContent account={account} />,
    },
    {
      key: CrmModules.Person,
      label: t(`entities.persons`, { count: 2 }),
      content: <PersonList account={account} />,
    },
    {
      key: CrmModules.Opportunity,
      label: t(`entities.opportunities`, { count: 2 }),
      content: <OpportunityList account={account} />,
    },
    ...(getCrmUiConfig().account?.tabs ?? [])
      .filter((tab) => tab.visible?.(account) ?? true)
      .map((tab) => ({
        sectionKey: tab.key,
        label: tab.label(t),
        content: tab.content(account),
        modules: tab.modules,
        action: tab.action,
      })),
  ];

  return <RoundPageContainer module={CrmModules.Account} id={account.id} tabs={tabs}></RoundPageContainer>;
}

export default function AccountContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { account } = useAccountContext();

  if (!account) return null;
  if (!hasPermissionToModule({ module: CrmModules.Account, action: Action.Read, data: account })) return null;

  return <AccountContainerInternal account={account} />;
}
