"use client";

import { getStageBgClass } from "../../pipeline-stage/data/PipelineStageColors";
import { sortPipelineStages } from "../../pipeline-stage/data/PipelineStageSort";
import { PipelineStageInterface } from "../../pipeline-stage/data/PipelineStageInterface";
import { PipelineStageService } from "../../pipeline-stage/data/PipelineStageService";
import { Tooltip, TooltipContent, TooltipTrigger } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type PipelineStageDotsProps = {
  pipelineId: string;
};

export default function PipelineStageDots({ pipelineId }: PipelineStageDotsProps) {
  const t = useTranslations();
  const [stages, setStages] = useState<PipelineStageInterface[]>([]);

  useEffect(() => {
    PipelineStageService.findManyByPipeline({ pipelineId, fetchAll: true })
      .then((data) => {
        const sorted = sortPipelineStages(Array.isArray(data) ? data : []);
        setStages(sorted);
      })
      .catch(() => {});
  }, [pipelineId]);

  if (stages.length === 0) return <span className="text-muted-foreground text-xs">—</span>;

  return (
    <div className="flex items-center gap-1">
      {stages.map((stage) => (
        <Tooltip key={stage.id}>
          <TooltipTrigger>
            <div className={`h-2 w-2 rounded-full ${getStageBgClass(stage.color)}`} />
          </TooltipTrigger>
          <TooltipContent>
            {stage.name} ({stage.percentage}%)
          </TooltipContent>
        </Tooltip>
      ))}
      <span className="text-muted-foreground ml-1 text-xs">
        {t("features.pipeline.stages.count", { count: stages.length })}
      </span>
    </div>
  );
}
