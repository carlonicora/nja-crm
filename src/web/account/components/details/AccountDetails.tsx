"use client";

import { CrmModules } from "../../../crm.registry";
import { useAccountContext } from "../../contexts/AccountContext";
import { AttributeElement, BlockNoteEditorContainer, ContentTitle } from "@carlonicora/nextjs-jsonapi/components";
import { useSharedContext } from "@carlonicora/nextjs-jsonapi/contexts";

import { useTranslations } from "next-intl";

function AccountDetailsInternal() {
  const { account, reloadAccount } = useAccountContext();
  const t = useTranslations();
  const { title } = useSharedContext();

  if (!account) return null;

  return (
    <div className="flex w-full flex-col gap-y-2">
      <ContentTitle type={title.type} element={title.element} functions={title.functions} module={CrmModules.Account} />
      <AttributeElement
        title={t(`features.account.fields.description.label`)}
        value={
          <BlockNoteEditorContainer
            id={`account-description-${account.id}`}
            type="account"
            initialContent={account.description}
            size="sm"
          />
        }
      />
      <AttributeElement title={t(`features.account.fields.website.label`)} value={account.website} />
      <AttributeElement title={t(`features.account.fields.legal_address.label`)} value={account.legal_address} />
      <AttributeElement title={t(`features.account.fields.image.label`)} value={account.image} />
      <AttributeElement
        title={t(`features.account.fields.account_types.label`)}
        value={account.account_types?.join(", ")}
      />
      <AttributeElement title={t(`features.account.fields.industry.label`)} value={account.industry} />
      <AttributeElement
        title={t(`features.account.fields.default_payment_terms.label`)}
        value={account.default_payment_terms?.toString()}
      />
      <AttributeElement title={t(`features.account.fields.base_currency.label`)} value={account.base_currency} />
      {account.contactDetails && account.contactDetails.length > 0 && (
        <AttributeElement
          title={t(`entities.contactdetails`, { count: 2 })}
          value={account.contactDetails.map((item) => item.id).join(", ")}
        />
      )}
    </div>
  );
}

export default function AccountDetails() {
  const { account } = useAccountContext();
  if (!account) return null;

  return <AccountDetailsInternal />;
}
