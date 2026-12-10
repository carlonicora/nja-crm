"use client";

import { CrmModules } from "../../../crm.registry";
import { AccountInterface } from "../../data/AccountInterface";
import { AccountService } from "../../data/AccountService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";

import { useTranslations } from "next-intl";

type AccountMultiSelectorProps = {
  id: string;
  form: any;
  currentAccount?: AccountInterface;
  label?: string;
  placeholder?: string;
  onChange?: (accounts?: AccountInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function AccountMultiSelector({
  id,
  form,
  currentAccount,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: AccountMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<AccountInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => AccountService.findMany(params)}
      module={CrmModules.Account}
      getLabel={(account) => account.name}
      excludeId={currentAccount?.id}
      onChange={onChange}
    />
  );
}
