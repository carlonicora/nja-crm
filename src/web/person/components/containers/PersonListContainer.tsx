"use client";

import { CrmModules } from "../../../crm.registry";
import PersonList from "../lists/PersonList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";

function PersonListContainerInternal() {
  return (
    <RoundPageContainer module={CrmModules.Person} fullWidth>
      <PersonList fullWidth />
    </RoundPageContainer>
  );
}

export default function PersonListContainer() {
  return <PersonListContainerInternal />;
}
