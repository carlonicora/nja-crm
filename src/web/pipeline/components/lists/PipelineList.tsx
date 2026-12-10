"use client";

import PipelineEditor from "../forms/PipelineEditor";
import { PipelineFields } from "../../data/PipelineFields";
import { PipelineInterface } from "../../data/PipelineInterface";
import { PipelineService } from "../../data/PipelineService";
import "../../hooks/usePipelineTableStructure";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";
import { CrmModules } from "../../../crm.registry";
import { getCrmUiConfig } from "../../../config/crm.ui.config";

type PipelineListProps = {
  fullWidth?: boolean;
};

export default function PipelineList({ fullWidth }: PipelineListProps) {
  const t = useTranslations();
  const { FavouriteToggle } = getCrmUiConfig().helpers;

  const data: DataListRetriever<PipelineInterface> = useDataListRetriever({
    module: CrmModules.Pipeline,
    retriever: (params) => PipelineService.findMany(params),
    retrieverParams: {},
  });

  const functions: ReactNode[] = [<PipelineEditor key="create-pipeline" />];

  if (fullWidth) functions.unshift(<FavouriteToggle key="fav" moduleName={CrmModules.Pipeline.name} />);

  return (
    <ContentListTable
      data={data}
      fields={[PipelineFields.name, PipelineFields.stages]}
      tableGeneratorType={CrmModules.Pipeline}
      functions={functions}
      title={t(`entities.pipelines`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
