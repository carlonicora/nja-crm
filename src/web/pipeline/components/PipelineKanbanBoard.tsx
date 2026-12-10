"use client";

import { OpportunityInterface } from "../../opportunity/data/OpportunityInterface";
import { OpportunityService } from "../../opportunity/data/OpportunityService";
import { PipelineStageInterface } from "../../pipeline-stage/data/PipelineStageInterface";
import PipelineStageColumn from "./PipelineStageColumn";
import { PipelineInterface } from "../data/PipelineInterface";
import { Kanban, KanbanBoard } from "@carlonicora/nextjs-jsonapi/components";
import { type DragEndEvent, type DragStartEvent, type UniqueIdentifier } from "@dnd-kit/core";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type PipelineKanbanBoardProps = {
  stages: PipelineStageInterface[];
  opportunities: OpportunityInterface[];
  pipeline: PipelineInterface;
  refreshOpportunities: () => Promise<void>;
  reloadPipeline: () => Promise<void>;
};

export default function PipelineKanbanBoard({
  stages,
  opportunities,
  pipeline,
  refreshOpportunities,
  reloadPipeline,
}: PipelineKanbanBoardProps) {
  const t = useTranslations();

  // Group opportunities by stage ID, sort by position
  const groupedOpportunities = useMemo(() => {
    const grouped: Record<string, OpportunityInterface[]> = {};
    for (const stage of stages) {
      grouped[stage.id] = [];
    }
    for (const opp of opportunities) {
      const stageId = opp.pipelineStage?.id;
      if (stageId && grouped[stageId]) {
        grouped[stageId].push(opp);
      }
    }
    // Sort within each group by position meta
    for (const stageId in grouped) {
      grouped[stageId].sort((a, b) => (a.pipelineStage?.position ?? 0) - (b.pipelineStage?.position ?? 0));
    }
    return grouped;
  }, [stages, opportunities]);

  // Kanban value: Record<stageId, opportunityId[]>
  const [kanbanValue, setKanbanValue] = useState<Record<UniqueIdentifier, string[]>>({});
  const prevKanbanValue = useRef<Record<UniqueIdentifier, string[]>>({});
  const draggedItemId = useRef<string | null>(null);

  // Rebuild kanban value when grouped opportunities change
  useEffect(() => {
    const value: Record<UniqueIdentifier, string[]> = {};
    for (const stage of stages) {
      value[stage.id] = (groupedOpportunities[stage.id] ?? []).map((o) => o.id);
    }
    setKanbanValue(value);
  }, [stages, groupedOpportunities]);

  // Opportunity lookup by ID
  const opportunityMap = useMemo(() => {
    const map = new Map<string, OpportunityInterface>();
    for (const opp of opportunities) {
      map.set(opp.id, opp);
    }
    return map;
  }, [opportunities]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      draggedItemId.current = event.active.id as string;
      // Deep copy for rollback
      const snapshot: Record<UniqueIdentifier, string[]> = {};
      for (const [key, val] of Object.entries(kanbanValue)) {
        snapshot[key] = [...val];
      }
      prevKanbanValue.current = snapshot;
    },
    [kanbanValue],
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const itemId = draggedItemId.current;
      draggedItemId.current = null;

      if (!itemId || !event.over) return;

      // Find which column the item is now in
      const newStageId = Object.keys(kanbanValue).find((stageId) => kanbanValue[stageId]?.includes(itemId));

      if (!newStageId) return;

      // Find where it was before
      const oldStageId = Object.keys(prevKanbanValue.current).find((stageId) =>
        prevKanbanValue.current[stageId]?.includes(itemId),
      );

      if (!oldStageId) return;

      // Check if anything actually changed
      const oldPosition = prevKanbanValue.current[oldStageId]?.indexOf(itemId) ?? -1;
      const newPosition = kanbanValue[newStageId]?.indexOf(itemId) ?? -1;

      if (newStageId === oldStageId && newPosition === oldPosition) return;

      // Patch the moved opportunity
      try {
        await OpportunityService.patch({
          id: itemId,
          pipelineStageId: newStageId,
          position: newPosition + 1,
        });
        await refreshOpportunities();
      } catch (error) {
        console.error("Failed to move opportunity:", error);
        setKanbanValue(prevKanbanValue.current);
      }
    },
    [kanbanValue, refreshOpportunities],
  );

  if (stages.length === 0) {
    return (
      <div className="text-muted-foreground flex min-h-[200px] items-center justify-center p-4 text-sm">
        {t("features.pipeline.stages.empty")}
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100svh-19rem)] overflow-x-auto">
      <Kanban
        value={kanbanValue}
        onValueChange={setKanbanValue}
        getItemValue={(item: string) => item}
        orientation="horizontal"
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <KanbanBoard className="min-h-0 gap-0">
          {stages.map((stage, index) => (
            <PipelineStageColumn
              key={stage.id}
              stage={stage}
              pipelineId={pipeline.id}
              pipeline={pipeline}
              opportunityIds={kanbanValue[stage.id] ?? []}
              opportunityMap={opportunityMap}
              onStageUpdated={async () => {
                await reloadPipeline();
                await refreshOpportunities();
              }}
              onStageDeleted={async () => {
                await reloadPipeline();
                await refreshOpportunities();
              }}
              isLast={index === stages.length - 1}
            />
          ))}
        </KanbanBoard>
      </Kanban>
    </div>
  );
}
