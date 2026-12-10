"use client";

import { CrmModules } from "../../../crm.registry";
import { AccountInterface } from "../../data/AccountInterface";
import { AccountService } from "../../data/AccountService";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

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
  return <AccountDeleterInternal {...props} />;
}
