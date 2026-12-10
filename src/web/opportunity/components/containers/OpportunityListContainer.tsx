"use client";

import OpportunityList from "../lists/OpportunityList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { CrmModules } from "../../../crm.registry";

function OpportunityListContainerInternal() {
  return (
    <RoundPageContainer module={CrmModules.Opportunity} fullWidth>
      <OpportunityList fullWidth />
    </RoundPageContainer>
  );
}

export default function OpportunityListContainer() {
  return <OpportunityListContainerInternal />;
}
