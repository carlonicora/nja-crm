"use client";

import { CrmModules } from "../../../crm.registry";
import { ContactDetailInterface } from "../../data/ContactDetailInterface";
import { ContactDetailService } from "../../data/ContactDetailService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";

type ContactDetailDeleterProps = {
  contactDetail: ContactDetailInterface;
};

function ContactDetailDeleterInternal({ contactDetail }: ContactDetailDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!contactDetail) return null;

  return (
    <CommonDeleter
      type={`contact-details`}
      deleteFunction={() => ContactDetailService.delete({ contactDetailId: contactDetail.id })}
      redirectTo={generateUrl({ page: CrmModules.ContactDetail })}
    />
  );
}

export default function ContactDetailDeleter(props: ContactDetailDeleterProps) {
  return <ContactDetailDeleterInternal {...props} />;
}
