"use client";

import { CrmModules } from "../../../crm.registry";
import ContactDetailList from "../lists/ContactDetailList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";

function ContactDetailListContainerInternal() {
  return (
    <RoundPageContainer module={CrmModules.ContactDetail}>
      <ContactDetailList />
    </RoundPageContainer>
  );
}

export default function ContactDetailListContainer() {
  return <ContactDetailListContainerInternal />;
}
