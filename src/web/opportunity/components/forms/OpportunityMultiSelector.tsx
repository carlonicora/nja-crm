"use client";

import { OpportunityInterface } from "../../data/OpportunityInterface";
import { OpportunityService } from "../../data/OpportunityService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { CrmModules } from "../../../crm.registry";

type OpportunityMultiSelectorProps = {
  id: string;
  form: any;
  currentOpportunity?: OpportunityInterface;
  label?: string;
  placeholder?: string;
  onChange?: (opportunities?: OpportunityInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function OpportunityMultiSelector({
  id,
  form,
  currentOpportunity,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: OpportunityMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<OpportunityInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => OpportunityService.findMany(params)}
      module={CrmModules.Opportunity}
      getLabel={(opportunity) => opportunity.name}
      excludeId={currentOpportunity?.id}
      onChange={onChange}
    />
  );
}
