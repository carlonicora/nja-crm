"use client";

import { CrmModules } from "../../../crm.registry";
import { useAccountContext } from "../../contexts/AccountContext";
import { AccountInterface } from "../../data/AccountInterface";
import { AccountService } from "../../data/AccountService";
import ContactDetailList from "../../../contact-detail/components/lists/ContactDetailList";
import LocationList from "../../../location/components/lists/LocationList";
import {
  AttributeElement,
  Badge,
  BlockNoteEditorContainer,
  EditableAvatar,
  getInitials,
  Link,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";

import { GlobeIcon, MapPinIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { AccountCrmStatusSelect } from "../inline/AccountCrmStatusSelect";

type AccountContentProps = {
  account: AccountInterface;
};

function hasBusinessDetails(account: AccountInterface, detailFieldCount: number): boolean {
  return !!(account.industry || account.default_payment_terms || account.base_currency || detailFieldCount > 0);
}

export function AccountContent({ account }: AccountContentProps) {
  const t = useTranslations();
  const { reloadAccount, setAccount } = useAccountContext();
  const { company } = useCurrentUserContext();

  // Only the configured cells that returned a value are shown and counted.
  const detailFields = (getCrmUiConfig().account?.detailFields?.(account, t) ?? []).filter(
    (field) => field.value !== undefined && field.value !== null && field.value !== "",
  );
  const hasDescription = account.description && Array.isArray(account.description) && account.description.length > 0;

  return (
    <div className="flex flex-col gap-y-8">
      {/* Hero Section */}
      <div className="flex items-start gap-x-6">
        <EditableAvatar
          entityId={account.id}
          companyId={company?.id ?? ""}
          module={CrmModules.Account}
          image={account.image}
          fallback={getInitials(account.name)}
          alt={account.name}
          patchImage={async (imageKey) => {
            const updated = await AccountService.patch({ id: account.id, image: imageKey });
            setAccount(updated);
          }}
          className="h-24 w-24"
          fallbackClassName="text-2xl"
        />
        <div className="flex flex-col gap-y-2">
          {account.account_types.length > 0 && (
            <div className="flex gap-x-1">
              {account.account_types.map((role) => (
                <Badge key={role} variant="secondary">
                  {t("features.account.fields.account_types.value", { value: role })}
                </Badge>
              ))}
            </div>
          )}
          <AccountCrmStatusSelect accountId={account.id} status={account.status} onStatusChanged={reloadAccount} />
          {account.website && (
            <Link
              href={account.website.startsWith("http") ? account.website : `https://${account.website}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary flex items-center gap-x-2 text-sm hover:underline"
            >
              <GlobeIcon className="h-4 w-4" />
              {account.website}
            </Link>
          )}
          {account.legal_address && (
            <div className="text-muted-foreground flex items-center gap-x-2 text-sm">
              <MapPinIcon className="h-4 w-4 shrink-0" />
              {account.legal_address}
            </div>
          )}
        </div>
      </div>

      {/* Business Details Section */}
      {hasBusinessDetails(account, detailFields.length) && (
        <div className="flex flex-col gap-y-3">
          <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {t("features.account.sections.additional_information")}
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {account.industry && (
              <AttributeElement title={t("features.account.fields.industry.label")} value={account.industry} />
            )}
            {account.account_types.includes("supplier") && account.default_payment_terms > 0 && (
              <AttributeElement
                title={t("features.account.fields.default_payment_terms.label")}
                value={`${account.default_payment_terms} ${t("generic.days")}`}
              />
            )}
            {account.base_currency && (
              <AttributeElement
                title={t("features.account.fields.base_currency.label")}
                value={account.base_currency}
              />
            )}
            {detailFields.map((field) => (
              <AttributeElement key={field.key} title={field.label} value={<>{field.value}</>} />
            ))}
          </div>
        </div>
      )}

      {/* Description Section */}
      {hasDescription && (
        <AttributeElement
          title={t("features.account.fields.description.label")}
          value={
            <BlockNoteEditorContainer
              id={`account-description-${account.id}`}
              type="account"
              initialContent={account.description}
              size="sm"
            />
          }
        />
      )}

      {/* Contact Details Section - Delegated to ContactDetailList */}
      <ContactDetailList account={account} onSaved={reloadAccount} />

      {/* Locations Section - Delegated to LocationList */}
      <LocationList account={account} onSaved={reloadAccount} />
    </div>
  );
}
