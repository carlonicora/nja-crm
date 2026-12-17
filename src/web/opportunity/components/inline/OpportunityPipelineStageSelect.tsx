"use client";

import { OpportunityService } from "../../data/OpportunityService";
import { PipelineStageService } from "../../../pipeline-stage/data/PipelineStageService";
import { PipelineStageInterface } from "../../../pipeline-stage/data/PipelineStageInterface";
import { sortPipelineStages } from "../../../pipeline-stage/data/PipelineStageSort";
import {
  errorToast,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { CrmModules } from "../../../crm.registry";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

type OpportunityPipelineStageSelectProps = {
  opportunityId: string;
  pipelineStage: PipelineStageInterface;
  onStageChanged: () => void;
};

function StageLabel({ color, name, percentage }: { color: string; name: string; percentage: number }) {
  return (
    <span className="flex items-center gap-x-1.5">
      <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color || "#9ca3af" }} />
      {name} ({percentage}%)
    </span>
  );
}

export function OpportunityPipelineStageSelect({
  opportunityId,
  pipelineStage,
  onStageChanged,
}: OpportunityPipelineStageSelectProps) {
  const t = useTranslations();
  const [currentStageId, setCurrentStageId] = useState(pipelineStage.id);
  const [currentStage, setCurrentStage] = useState(pipelineStage);
  const [stages, setStages] = useState<PipelineStageInterface[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const leaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canUpdate = useCurrentUserContext().hasPermissionToModule({
    module: CrmModules.Opportunity,
    action: Action.Update,
  });

  useEffect(() => {
    setCurrentStageId(pipelineStage.id);
    setCurrentStage(pipelineStage);
  }, [pipelineStage]);

  useEffect(() => {
    if (!canUpdate) return;
    if (stages.length > 0) return;
    if (!pipelineStage.pipeline?.id) return;

    PipelineStageService.findManyByPipeline({
      pipelineId: pipelineStage.pipeline.id,
      fetchAll: true,
    }).then((result) => setStages(sortPipelineStages(result)));
  }, [canUpdate, pipelineStage.pipeline?.id, stages.length]);

  const handleMouseEnter = useCallback(() => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    leaveTimeoutRef.current = setTimeout(() => {
      if (!isOpen) {
        setIsHovered(false);
      }
    }, 150);
  }, [isOpen]);

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setIsHovered(false);
    }
  }, []);

  const handleChange = useCallback(
    async (value: string) => {
      if (value === currentStageId) return;

      const previousStageId = currentStageId;
      const previousStage = currentStage;
      const newStage = stages.find((s) => s.id === value);

      if (newStage) {
        setCurrentStageId(value);
        setCurrentStage(newStage);
      }
      setIsLoading(true);

      try {
        await OpportunityService.patch({ id: opportunityId, pipelineStageId: value });
        onStageChanged();
      } catch (error) {
        setCurrentStageId(previousStageId);
        setCurrentStage(previousStage);
        errorToast({
          title: t("generic.errors.update"),
          error,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [opportunityId, currentStageId, currentStage, stages, onStageChanged, t],
  );

  if (!canUpdate)
    return (
      <div data-testid="opportunity-stage-readonly" className="flex h-7 w-52 items-center px-2 py-1.5 text-xs">
        <StageLabel color={currentStage.color} name={currentStage.name} percentage={currentStage.percentage} />
      </div>
    );

  return (
    <div className="h-7 w-52" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      {!isHovered && !isOpen ? (
        <div className="flex h-7 w-52 cursor-pointer items-center rounded-md border border-transparent px-2 py-1.5 text-xs/relaxed">
          <StageLabel color={currentStage.color} name={currentStage.name} percentage={currentStage.percentage} />
        </div>
      ) : (
        <Select
          value={currentStageId}
          onValueChange={handleChange}
          disabled={isLoading}
          open={isOpen}
          onOpenChange={handleOpenChange}
        >
          <SelectTrigger className="w-52">
            <SelectValue>
              <StageLabel color={currentStage.color} name={currentStage.name} percentage={currentStage.percentage} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {stages.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                <StageLabel color={s.color} name={s.name} percentage={s.percentage} />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
