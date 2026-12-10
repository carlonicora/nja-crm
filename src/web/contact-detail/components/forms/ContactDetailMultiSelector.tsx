"use client";

import { CrmModules } from "../../../crm.registry";
import { ContactDetailInterface } from "../../data/ContactDetailInterface";
import { ContactDetailService } from "../../data/ContactDetailService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";

import { useTranslations } from "next-intl";

type ContactDetailMultiSelectorProps = {
  id: string;
  form: any;
  currentContactDetail?: ContactDetailInterface;
  label?: string;
  placeholder?: string;
  onChange?: (contactDetails?: ContactDetailInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function ContactDetailMultiSelector({
  id,
  form,
  currentContactDetail,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: ContactDetailMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<ContactDetailInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => ContactDetailService.findMany(params)}
      module={CrmModules.ContactDetail}
      getLabel={(contactDetail) => contactDetail.value}
      excludeId={currentContactDetail?.id}
      onChange={onChange}
    />
  );
}
