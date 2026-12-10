"use client";

import { CrmModules } from "../../../crm.registry";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { AccountInterface } from "../../../account/data/AccountInterface";
import PersonEditor from "../forms/PersonEditor";
import { PersonFields } from "../../data/PersonFields";
import { PersonInterface } from "../../data/PersonInterface";
import { PersonService } from "../../data/PersonService";
import "../../hooks/usePersonTableStructure";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";

import { useTranslations } from "next-intl";
import { ReactNode } from "react";

type PersonListProps = {
  fullWidth?: boolean;
  account?: AccountInterface;
};

export default function PersonList({ fullWidth, account }: PersonListProps) {
  const { FavouriteToggle } = getCrmUiConfig().helpers;
  const t = useTranslations();

  const data: DataListRetriever<PersonInterface> = useDataListRetriever({
    module: CrmModules.Person,
    retriever: (params) => (account ? PersonService.findManyByAccount(params) : PersonService.findMany(params)),
    retrieverParams: account ? { accountId: account.id } : {},
  });

  const functions: ReactNode[] = [<PersonEditor account={account} key="create-person" />];

  if (fullWidth) functions.unshift(<FavouriteToggle key="fav" moduleName={CrmModules.Person.name} />);

  const fields = account
    ? [
        PersonFields.name,
        PersonFields.role,
        PersonFields.department,
        PersonFields.primaryEmail,
        PersonFields.primaryPhone,
      ]
    : [
        PersonFields.name,
        PersonFields.account,
        PersonFields.role,
        PersonFields.department,
        PersonFields.primaryEmail,
        PersonFields.primaryPhone,
      ];

  return (
    <ContentListTable
      data={data}
      fields={fields}
      tableGeneratorType={CrmModules.Person}
      functions={functions}
      title={t(`entities.persons`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
