"use client";

import { CrmModules } from "../../../crm.registry";
import { AccountInterface } from "../../data/AccountInterface";
import { AccountService } from "../../data/AccountService";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";

import { useTranslations } from "next-intl";

type AccountDeleterProps = {
  account: AccountInterface;
};

function AccountDeleterInternal({ account }: AccountDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!account) return null;

  return (
    <CommonDeleter
      testId="account-delete"
      type={`accounts`}
      deleteFunction={async () => {
        try {
          await AccountService.delete({ accountId: account.id });
        } catch (error) {
          // The app's refusals reach CommonDeleter's toast translated.
          const translate = getCrmUiConfig().account?.errorTranslator ?? ((e: unknown) => e);
          throw translate(error, t);
        }
      }}
      redirectTo={generateUrl({ page: CrmModules.Account })}
    />
  );
}

export default function AccountDeleter(props: AccountDeleterProps) {
  const { hasPermissionToModule } = useCurrentUserContext();

  if (!hasPermissionToModule({ module: CrmModules.Account, action: Action.Delete, data: props.account })) return null;

  return <AccountDeleterInternal {...props} />;
}
