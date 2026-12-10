"use client";

import { PipelineInterface } from "../../data/PipelineInterface";
import { PipelineService } from "../../data/PipelineService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { CrmModules } from "../../../crm.registry";

type PipelineMultiSelectorProps = {
  id: string;
  form: any;
  currentPipeline?: PipelineInterface;
  label?: string;
  placeholder?: string;
  onChange?: (pipelines?: PipelineInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function PipelineMultiSelector({
  id,
  form,
  currentPipeline,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: PipelineMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<PipelineInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => PipelineService.findMany(params)}
      module={CrmModules.Pipeline}
      getLabel={(pipeline) => pipeline.name}
      excludeId={currentPipeline?.id}
      onChange={onChange}
    />
  );
}
