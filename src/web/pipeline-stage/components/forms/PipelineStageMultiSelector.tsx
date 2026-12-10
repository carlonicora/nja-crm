"use client";

import { PipelineStageInterface } from "../../data/PipelineStageInterface";
import { PipelineStageService } from "../../data/PipelineStageService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { CrmModules } from "../../../crm.registry";

type PipelineStageMultiSelectorProps = {
  id: string;
  form: any;
  currentPipelineStage?: PipelineStageInterface;
  label?: string;
  placeholder?: string;
  onChange?: (pipelineStages?: PipelineStageInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function PipelineStageMultiSelector({
  id,
  form,
  currentPipelineStage,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: PipelineStageMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<PipelineStageInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => PipelineStageService.findMany(params)}
      module={CrmModules.PipelineStage}
      getLabel={(pipelineStage) => pipelineStage.name}
      excludeId={currentPipelineStage?.id}
      onChange={onChange}
    />
  );
}
