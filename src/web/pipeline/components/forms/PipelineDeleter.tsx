"use client";

import { PipelineInterface } from "../../data/PipelineInterface";
import { PipelineService } from "../../data/PipelineService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";

import { CrmModules } from "../../../crm.registry";

type PipelineDeleterProps = {
  pipeline: PipelineInterface;
};

function PipelineDeleterInternal({ pipeline }: PipelineDeleterProps) {
  const generateUrl = usePageUrlGenerator();

  if (!pipeline) return null;

  return (
    <CommonDeleter
      type={CrmModules.Pipeline.name}
      testId="pipeline-delete"
      deleteFunction={() => PipelineService.delete({ pipelineId: pipeline.id })}
      redirectTo={generateUrl({ page: CrmModules.Pipeline })}
    />
  );
}

export default function PipelineDeleter(props: PipelineDeleterProps) {
  const { hasPermissionToModule } = useCurrentUserContext();

  if (!hasPermissionToModule({ module: CrmModules.Pipeline, action: Action.Delete, data: props.pipeline })) return null;

  return <PipelineDeleterInternal {...props} />;
}
