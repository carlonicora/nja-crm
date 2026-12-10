"use client";

import { CrmModules } from "../../../crm.registry";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import AccountEditor from "../forms/AccountEditor";
import { AccountFields } from "../../data/AccountFields";
import { AccountInterface } from "../../data/AccountInterface";
import { AccountService } from "../../data/AccountService";
import "../../hooks/useAccountTableStructure";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";

import { useTranslations } from "next-intl";
import { ReactNode } from "react";

type AccountListProps = {
  fullWidth?: boolean;
  role?: string;
};

export default function AccountList({ fullWidth, role }: AccountListProps) {
  const t = useTranslations();
  const { FavouriteToggle } = getCrmUiConfig().helpers;

  const data: DataListRetriever<AccountInterface> = useDataListRetriever({
    module: CrmModules.Account,
    retriever: (params) => AccountService.findMany({ ...params, role }),
    retrieverParams: {},
  });

  const defaultAccountTypes = role ? [role] : [];

  const functions: ReactNode[] = [<AccountEditor key="create-account" defaultAccountTypes={defaultAccountTypes} />];

  if (fullWidth)
    functions.unshift(
      <FavouriteToggle key="fav" moduleName={role === `supplier` ? `suppliers` : CrmModules.Account.name} />,
    );

  return (
    <ContentListTable
      data={data}
      fields={[AccountFields.name, AccountFields.account_types, AccountFields.status, AccountFields.website]}
      tableGeneratorType={CrmModules.Account}
      functions={functions}
      title={role === "supplier" ? t(`entities.suppliers`, { count: 2 }) : t(`entities.accounts`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
