"use client";

import { AccountInterface } from "../../../account/data/AccountInterface";
import OpportunityEditor from "../forms/OpportunityEditor";
import { OpportunityFields } from "../../data/OpportunityFields";
import { OpportunityInterface } from "../../data/OpportunityInterface";
import { OpportunityService } from "../../data/OpportunityService";
import "../../hooks/useOpportunityTableStructure";
import { PersonInterface } from "../../../person/data/PersonInterface";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";
import { CrmModules } from "../../../crm.registry";
import { getCrmUiConfig } from "../../../config/crm.ui.config";

type OpportunityListProps = {
  fullWidth?: boolean;
  account?: AccountInterface;
  person?: PersonInterface;
};

export default function OpportunityList({ fullWidth, account, person }: OpportunityListProps) {
  const t = useTranslations();
  const { FavouriteToggle } = getCrmUiConfig().helpers;

  const data: DataListRetriever<OpportunityInterface> = useDataListRetriever({
    module: CrmModules.Opportunity,
    retriever: (params) =>
      account
        ? OpportunityService.findManyByAccount(params)
        : person
          ? OpportunityService.findManyByPerson(params)
          : OpportunityService.findMany(params),
    retrieverParams: account ? { accountId: account.id } : person ? { personId: person.id } : {},
  });

  const fields =
    account || person
      ? [
          OpportunityFields.name,
          OpportunityFields.pipelineStage,
          OpportunityFields.value,
          OpportunityFields.expected_close_date,
        ]
      : [
          OpportunityFields.name,
          OpportunityFields.account,
          OpportunityFields.pipelineStage,
          OpportunityFields.value,
          OpportunityFields.expected_close_date,
        ];

  const functions: ReactNode[] = [<OpportunityEditor account={account} person={person} key="create-opportunity" />];

  if (fullWidth) functions.unshift(<FavouriteToggle key="fav" moduleName={CrmModules.Opportunity.name} />);

  return (
    <ContentListTable
      data={data}
      fields={fields}
      tableGeneratorType={CrmModules.Opportunity}
      functions={functions}
      title={t(`entities.opportunities`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
