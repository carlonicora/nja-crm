"use client";

import { CrmModules } from "../../../crm.registry";
import { LocationInterface } from "../../data/LocationInterface";
import { LocationService } from "../../data/LocationService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";

import { useTranslations } from "next-intl";

type LocationMultiSelectorProps = {
  id: string;
  form: any;
  currentLocation?: LocationInterface;
  label?: string;
  placeholder?: string;
  onChange?: (locations?: LocationInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function LocationMultiSelector({
  id,
  form,
  currentLocation,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: LocationMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<LocationInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => LocationService.findMany(params)}
      module={CrmModules.Location}
      getLabel={(location) => location.address}
      excludeId={currentLocation?.id}
      onChange={onChange}
    />
  );
}
