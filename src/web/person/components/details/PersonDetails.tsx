"use client";

import { CrmModules } from "../../../crm.registry";
import { usePersonContext } from "../../contexts/PersonContext";
import { AttributeElement, ContentTitle, ReactMarkdownContainer } from "@carlonicora/nextjs-jsonapi/components";
import { useSharedContext } from "@carlonicora/nextjs-jsonapi/contexts";

import { useTranslations } from "next-intl";

function PersonDetailsInternal() {
  const { person, reloadPerson } = usePersonContext();
  const t = useTranslations();
  const { title } = useSharedContext();

  if (!person) return null;

  return (
    <div className="flex w-full flex-col gap-y-2">
      <ContentTitle type={title.type} element={title.element} functions={title.functions} module={CrmModules.Person} />
      <AttributeElement title={t(`features.person.fields.title.label`)} value={person.title} />
      <AttributeElement title={t(`features.person.fields.first_name.label`)} value={person.first_name} />
      <AttributeElement title={t(`features.person.fields.last_name.label`)} value={person.last_name} />
      <AttributeElement title={t(`features.person.fields.image.label`)} value={person.image} />
      <AttributeElement title={t(`features.person.fields.department.label`)} value={person.department} />
      {person.account && (
        <AttributeElement title={t(`generic.relationships.account.label`)} value={person.account.name} />
      )}
      {person.contactDetails && person.contactDetails.length > 0 && (
        <AttributeElement
          title={t(`entities.contactdetails`, { count: 2 })}
          value={person.contactDetails.map((item) => item.id).join(", ")}
        />
      )}
    </div>
  );
}

export default function PersonDetails() {
  const { person } = usePersonContext();
  if (!person) return null;

  return <PersonDetailsInternal />;
}
