"use client";

import { CrmModules } from "../../../crm.registry";
import { PersonInterface } from "../../data/PersonInterface";
import { PersonService } from "../../data/PersonService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";

import { useTranslations } from "next-intl";

type PersonMultiSelectorProps = {
  id: string;
  form: any;
  currentPerson?: PersonInterface;
  label?: string;
  placeholder?: string;
  onChange?: (persons?: PersonInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function PersonMultiSelector({
  id,
  form,
  currentPerson,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: PersonMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<PersonInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => PersonService.findMany(params)}
      module={CrmModules.Person}
      getLabel={(person) => person.title}
      excludeId={currentPerson?.id}
      onChange={onChange}
    />
  );
}
