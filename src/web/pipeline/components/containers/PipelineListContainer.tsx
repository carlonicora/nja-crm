"use client";

import PipelineList from "../lists/PipelineList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { CrmModules } from "../../../crm.registry";

function PipelineListContainerInternal() {
  return (
    <RoundPageContainer module={CrmModules.Pipeline} fullWidth>
      <PipelineList fullWidth />
    </RoundPageContainer>
  );
}

export default function PipelineListContainer() {
  return <PipelineListContainerInternal />;
}
