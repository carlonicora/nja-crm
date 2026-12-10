"use client";

import { OpportunityInterface } from "../../../opportunity/data/OpportunityInterface";
import { OpportunityService } from "../../../opportunity/data/OpportunityService";
import { sortPipelineStages } from "../../../pipeline-stage/data/PipelineStageSort";
import PipelineKanbanBoard from "../PipelineKanbanBoard";
import PipelineStats from "../PipelineStats";
import { usePipelineContext } from "../../contexts/PipelineContext";
import { PipelineInterface } from "../../data/PipelineInterface";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CrmModules } from "../../../crm.registry";

type PipelineContainerProps = {
  pipeline: PipelineInterface;
};

function PipelineContainerInternal({ pipeline }: PipelineContainerProps) {
  const t = useTranslations();
  const { reloadPipeline } = usePipelineContext();
  const [opportunities, setOpportunities] = useState<OpportunityInterface[]>([]);
  const [loading, setLoading] = useState(true);

  const stages = useMemo(() => sortPipelineStages(pipeline.pipelineStages), [pipeline.pipelineStages]);

  const fetchOpportunities = useCallback(async () => {
    try {
      const data = await OpportunityService.findManyByPipeline({ pipelineId: pipeline.id });
      setOpportunities(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch opportunities:", error);
      setOpportunities([]);
    } finally {
      setLoading(false);
    }
  }, [pipeline.id]);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  const refreshOpportunities = useCallback(async () => {
    await fetchOpportunities();
  }, [fetchOpportunities]);

  if (loading) {
    return (
      <RoundPageContainer module={CrmModules.Pipeline} fullWidth forceHeader scroll="fixed">
        <div className="text-muted-foreground p-4 text-sm">{t("generic.loading")}</div>
      </RoundPageContainer>
    );
  }

  return (
    // scroll="fixed": PipelineKanbanBoard is viewport-bound
    // (`h-[calc(100svh-19rem)]`), so the board must sit in a shell that never
    // scrolls the document.
    <RoundPageContainer module={CrmModules.Pipeline} fullWidth forceHeader scroll="fixed">
      <div className="flex w-full flex-col gap-y-4">
        <PipelineStats opportunities={opportunities} currency={pipeline.currency} />
        <PipelineKanbanBoard
          stages={stages}
          opportunities={opportunities}
          pipeline={pipeline}
          refreshOpportunities={refreshOpportunities}
          reloadPipeline={reloadPipeline}
        />
      </div>
    </RoundPageContainer>
  );
}

export default function PipelineContainer() {
  const { pipeline } = usePipelineContext();
  if (!pipeline) return null;

  return <PipelineContainerInternal pipeline={pipeline} />;
}
