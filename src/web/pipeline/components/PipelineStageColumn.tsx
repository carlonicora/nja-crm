"use client";

import { OpportunityInterface } from "../../opportunity/data/OpportunityInterface";
import { getStageBgClass } from "../../pipeline-stage/data/PipelineStageColors";
import { PipelineStageInterface } from "../../pipeline-stage/data/PipelineStageInterface";
import { PipelineStageService } from "../../pipeline-stage/data/PipelineStageService";
import PipelineStageEditor from "./forms/PipelineStageEditor";
import { PipelineInterface } from "../data/PipelineInterface";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action, cn } from "@carlonicora/nextjs-jsonapi/core";
import {
  Badge,
  Button,
  CommonDeleter,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  KanbanColumn,
  KanbanItem,
  Link,
  TableCellAvatar,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useMemo } from "react";
import { CrmModules } from "../../crm.registry";
import { getCrmUiConfig } from "../../config/crm.ui.config";

type PipelineStageColumnProps = {
  stage: PipelineStageInterface;
  pipelineId: string;
  pipeline: PipelineInterface;
  opportunityIds: string[];
  opportunityMap: Map<string, OpportunityInterface>;
  onStageUpdated: (stage?: PipelineStageInterface) => void;
  onStageDeleted: (stageId?: string) => void;
  isLast?: boolean;
};

export default function PipelineStageColumn({
  stage,
  pipelineId,
  pipeline,
  opportunityIds,
  opportunityMap,
  onStageUpdated,
  onStageDeleted,
  isLast,
}: PipelineStageColumnProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { formatCurrency } = getCrmUiConfig().helpers;
  const generateUrl = usePageUrlGenerator();
  const [showDeleter, setShowDeleter] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const { hasPermissionToModule } = useCurrentUserContext();
  const canEditStage = hasPermissionToModule({ module: CrmModules.PipelineStage, action: Action.Update, data: stage });
  const canDeleteStage = hasPermissionToModule({
    module: CrmModules.PipelineStage,
    action: Action.Delete,
    data: stage,
  });
  const canMoveOpportunities = hasPermissionToModule({ module: CrmModules.Opportunity, action: Action.Update });

  const opportunities = useMemo(
    () => opportunityIds.map((id) => opportunityMap.get(id)).filter(Boolean) as OpportunityInterface[],
    [opportunityIds, opportunityMap],
  );

  const effectiveValue = (opportunity: OpportunityInterface): number =>
    opportunity.effective_value ?? opportunity.value ?? 0;

  return (
    <>
      {showDeleter && (
        <CommonDeleter
          type={CrmModules.PipelineStage.name}
          deleteFunction={async () => {
            await PipelineStageService.delete({ pipelineStageId: stage.id });
            onStageDeleted();
          }}
          forceShow
        />
      )}
      <KanbanColumn
        value={stage.id}
        className={cn(
          "min-w-[220px] gap-0 rounded-none border-0 bg-transparent p-0 dark:bg-transparent",
          !isLast && "border-r border-border",
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <div className="flex items-center gap-1.5">
            <div className={cn("h-2 w-2 shrink-0 rounded-full", getStageBgClass(stage.color))} />
            <span className="text-xs font-medium">{stage.name}</span>
            <span className="text-muted-foreground text-xs">{stage.percentage}%</span>
            <Badge variant="secondary" className="pointer-events-none rounded-sm text-xs">
              {opportunities.length}
            </Badge>
          </div>
          <div className="flex items-center gap-1">
            {stage.is_quoted && (
              <span className="text-xs text-blue-500">{t("features.pipelinestage.fields.is_quoted.label")}</span>
            )}
            {stage.is_won && (
              <span className="text-xs text-green-500">{t("features.pipelinestage.fields.is_won.label")}</span>
            )}
            {stage.is_lost && (
              <span className="text-xs text-red-500">{t("features.pipelinestage.fields.is_lost.label")}</span>
            )}
            {(canEditStage || canDeleteStage) && (
              <div onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="text-muted-foreground"
                        data-testid="pipeline-stage-menu"
                        data-stage-id={stage.id}
                      />
                    }
                  >
                    <MoreVertical className="h-3.5 w-3.5" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {canEditStage && (
                      <DropdownMenuItem onClick={() => setEditOpen(true)}>
                        <Pencil className="mr-2 h-3.5 w-3.5" />
                        {t("generic.edit")}
                      </DropdownMenuItem>
                    )}
                    {canDeleteStage && (
                      <DropdownMenuItem
                        onClick={() => setShowDeleter(true)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 h-3.5 w-3.5" />
                        {t("generic.delete")}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </div>

        {/* Opportunity cards */}
        <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-2">
          {opportunities.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <span className="text-muted-foreground/50 text-xs">
                {t("features.pipeline.stages.opportunitiesPlaceholder")}
              </span>
            </div>
          ) : (
            opportunities.map((opportunity) => (
              <KanbanItem
                key={opportunity.id}
                value={opportunity.id}
                asHandle={canMoveOpportunities}
                data-testid="pipeline-opportunity-card"
                data-opportunity-id={opportunity.id}
              >
                <div className="bg-card rounded-md border p-3 shadow-xs">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="line-clamp-1 text-sm font-semibold">
                        <div
                          onPointerDown={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                          className="pointer-events-auto touch-auto"
                        >
                          <Link href={generateUrl({ page: CrmModules.Opportunity, id: opportunity.id })}>
                            {opportunity.name}
                          </Link>
                        </div>
                      </div>
                      <Tooltip>
                        <TooltipTrigger>
                          <Badge variant="secondary" className="shrink-0 text-xs">
                            {formatCurrency(
                              Math.round((effectiveValue(opportunity) * stage.percentage) / 100),
                              pipeline.currency,
                            )}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent className="flex w-64 flex-col">
                          <div className="grid grid-cols-2 gap-1">
                            <div>{t("features.pipeline.labels.estimated_value")}</div>
                            <div className="text-end">
                              {formatCurrency(effectiveValue(opportunity), pipeline.currency)}
                            </div>
                            <div>{t("features.pipeline.labels.sales_certainty")}</div>
                            <div className="text-end">{stage.percentage}%</div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <div className="text-muted-foreground flex items-center justify-between text-xs">
                      <div className="flex items-center">
                        <TableCellAvatar
                          image={opportunity.account.image}
                          name={opportunity.account.name}
                          className="mr-1 h-5 w-5"
                        />
                        <span className="line-clamp-1">{opportunity.account.name}</span>
                      </div>
                      <time className="tabular-nums">
                        {opportunity.createdAt?.toLocaleDateString(locale, { dateStyle: "medium" }) ?? ""}
                      </time>
                    </div>
                  </div>
                </div>
              </KanbanItem>
            ))
          )}
        </div>
      </KanbanColumn>

      {canEditStage && (
        <PipelineStageEditor
          pipelineId={pipelineId}
          stage={stage}
          propagateChanges={onStageUpdated}
          dialogOpen={editOpen}
          onDialogOpenChange={setEditOpen}
        />
      )}
    </>
  );
}
