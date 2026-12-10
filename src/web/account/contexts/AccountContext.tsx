"use client";

import { CrmModules } from "../../crm.registry";
import AccountDeleter from "../components/forms/AccountDeleter";
import AccountEditor from "../components/forms/AccountEditor";
import { getCrmUiConfig } from "../../config/crm.ui.config";
import { AccountInterface } from "../data/AccountInterface";
import { AccountService } from "../data/AccountService";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, Fragment, ReactNode, useContext, useState } from "react";

interface AccountContextType {
  account: AccountInterface | undefined;
  setAccount: (value: AccountInterface | undefined) => void;
  reloadAccount: () => Promise<void>;
}

const AccountContext = createContext<AccountContextType | undefined>(undefined);

type AccountProviderProps = {
  children: ReactNode;
  dehydratedAccount?: JsonApiHydratedDataInterface;
};

export const AccountProvider = ({ children, dehydratedAccount }: AccountProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [account, setAccount] = useState<AccountInterface | undefined>(
    dehydratedAccount ? rehydrate<AccountInterface>(CrmModules.Account, dehydratedAccount) : undefined,
  );

  const reloadAccount = async () => {
    if (!account) return;

    const freshAccount = await AccountService.findOne({ id: account.id });
    setAccount(freshAccount);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.accounts`, { count: 2 }),
      href: generateUrl({ page: CrmModules.Account }),
    });

    if (account)
      response.push({
        name: account.name,
        href: generateUrl({ page: CrmModules.Account, id: account.id }),
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.accounts`, { count: account ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (account) {
      response.element = account.name;

      for (const action of getCrmUiConfig().account?.headerActions ?? []) {
        if (action.visible?.(account) ?? true)
          functions.push(<Fragment key={action.key}>{action.render(account)}</Fragment>);
      }
      functions.push(<AccountDeleter key={`AccountDeleter`} account={account} />);
      functions.push(<AccountEditor key={`AccountEditor`} account={account} propagateChanges={setAccount} />);
      // } else {
      //   functions.push(<AccountEditor key={`AccountEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <AccountContext.Provider
        value={{
          account: account,
          setAccount: setAccount,
          reloadAccount: reloadAccount,
        }}
      >
        {children}
      </AccountContext.Provider>
    </SharedProvider>
  );
};

export const useAccountContext = (): AccountContextType => {
  const context = useContext(AccountContext);
  if (context === undefined) {
    throw new Error("useAccountContext must be used within a AccountProvider");
  }
  return context;
};
