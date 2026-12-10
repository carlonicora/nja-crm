"use client";

import { CrmModules } from "../../../crm.registry";
import { useContactDetailContext } from "../../contexts/ContactDetailContext";
import { AttributeElement, ContentTitle, ReactMarkdownContainer } from "@carlonicora/nextjs-jsonapi/components";
import { useSharedContext } from "@carlonicora/nextjs-jsonapi/contexts";

import { useTranslations } from "next-intl";

function ContactDetailDetailsInternal() {
  const { contactDetail, reloadContactDetail } = useContactDetailContext();
  const t = useTranslations();
  const { title } = useSharedContext();

  if (!contactDetail) return null;

  return (
    <div className="flex w-full flex-col gap-y-2">
      <ContentTitle
        type={title.type}
        element={title.element}
        functions={title.functions}
        module={CrmModules.ContactDetail}
      />
      <AttributeElement title={t(`features.contactdetail.fields.value.label`)} value={contactDetail.value} />
      <AttributeElement title={t(`features.contactdetail.fields.label.label`)} value={contactDetail.label} />
      <AttributeElement
        title={t(`features.contactdetail.fields.isPrimary.label`)}
        value={contactDetail.isPrimary ? t(`generic.yes`) : t(`generic.no`)}
      />
    </div>
  );
}

export default function ContactDetailDetails() {
  const { contactDetail } = useContactDetailContext();
  if (!contactDetail) return null;

  return <ContactDetailDetailsInternal />;
}
