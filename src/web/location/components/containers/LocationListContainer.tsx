"use client";

import { CrmModules } from "../../../crm.registry";
import LocationList from "../lists/LocationList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";

function LocationListContainerInternal() {
  return (
    <RoundPageContainer module={CrmModules.Location}>
      <LocationList />
    </RoundPageContainer>
  );
}

export default function LocationListContainer() {
  return <LocationListContainerInternal />;
}
