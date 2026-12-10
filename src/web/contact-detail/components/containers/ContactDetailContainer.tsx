"use client";

import { CrmModules } from "../../../crm.registry";
import ContactDetailDetails from "../details/ContactDetailDetails";
import { useContactDetailContext } from "../../contexts/ContactDetailContext";
import { ContactDetailInterface } from "../../data/ContactDetailInterface";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";

type ContactDetailContainerProps = {
  contactDetail: ContactDetailInterface;
};

function ContactDetailContainerInternal({ contactDetail }: ContactDetailContainerProps) {
  return (
    <RoundPageContainer module={CrmModules.ContactDetail} details={<ContactDetailDetails />}>
      <div className="flex w-full flex-col gap-y-4">{/* Add custom content sections here */}</div>
    </RoundPageContainer>
  );
}

export default function ContactDetailContainer() {
  const { contactDetail } = useContactDetailContext();
  if (!contactDetail) return null;

  return <ContactDetailContainerInternal contactDetail={contactDetail} />;
}
