"use client";

import PipelineDeleter from "../components/forms/PipelineDeleter";
import PipelineEditor from "../components/forms/PipelineEditor";
import PipelineStageEditor from "../components/forms/PipelineStageEditor";
import { PipelineInterface } from "../data/PipelineInterface";
import { PipelineService } from "../data/PipelineService";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useCallback, useContext, useState } from "react";
import { CrmModules } from "../../crm.registry";

interface PipelineContextType {
  pipeline: PipelineInterface | undefined;
  setPipeline: (value: PipelineInterface | undefined) => void;
  reloadPipeline: () => Promise<void>;
}

const PipelineContext = createContext<PipelineContextType | undefined>(undefined);

type PipelineProviderProps = {
  children: ReactNode;
  dehydratedPipeline?: JsonApiHydratedDataInterface;
};

export const PipelineProvider = ({ children, dehydratedPipeline }: PipelineProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [pipeline, setPipeline] = useState<PipelineInterface | undefined>(
    dehydratedPipeline ? rehydrate<PipelineInterface>(CrmModules.Pipeline, dehydratedPipeline) : undefined,
  );

  const reloadPipeline = useCallback(async () => {
    if (!pipeline) return;
    const freshPipeline = await PipelineService.findOne({ id: pipeline.id });
    setPipeline(freshPipeline);
  }, [pipeline]);

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.pipelines`, { count: 2 }),
      href: generateUrl({ page: CrmModules.Pipeline }),
    });

    if (pipeline)
      response.push({
        name: pipeline.name,
        href: generateUrl({ page: CrmModules.Pipeline, id: pipeline.id }),
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.pipelines`, { count: pipeline ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (pipeline) {
      response.element = pipeline.name;

      functions.push(
        <PipelineStageEditor
          key="PipelineStageEditor"
          pipelineId={pipeline.id}
          propagateChanges={async () => {
            await reloadPipeline();
          }}
        />,
      );
      functions.push(<PipelineDeleter key="PipelineDeleter" pipeline={pipeline} />);
      functions.push(<PipelineEditor key="PipelineEditor" pipeline={pipeline} propagateChanges={setPipeline} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <PipelineContext.Provider
        value={{
          pipeline: pipeline,
          setPipeline: setPipeline,
          reloadPipeline: reloadPipeline,
        }}
      >
        {children}
      </PipelineContext.Provider>
    </SharedProvider>
  );
};

export const usePipelineContext = (): PipelineContextType => {
  const context = useContext(PipelineContext);
  if (context === undefined) {
    throw new Error("usePipelineContext must be used within a PipelineProvider");
  }
  return context;
};
