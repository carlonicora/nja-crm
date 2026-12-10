"use client";

import { PipelineInterface } from "../../data/PipelineInterface";
import { PipelineService } from "../../data/PipelineService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";
import { CrmModules } from "../../../crm.registry";

type PipelineDeleterProps = {
  pipeline: PipelineInterface;
};

function PipelineDeleterInternal({ pipeline }: PipelineDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!pipeline) return null;

  return (
    <CommonDeleter
      type={CrmModules.Pipeline.name}
      deleteFunction={() => PipelineService.delete({ pipelineId: pipeline.id })}
      redirectTo={generateUrl({ page: CrmModules.Pipeline })}
    />
  );
}

export default function PipelineDeleter(props: PipelineDeleterProps) {
  return <PipelineDeleterInternal {...props} />;
}
