"use client";

import { CrmModules } from "../../../crm.registry";
import { useLocationContext } from "../../contexts/LocationContext";
import { AttributeElement, ContentTitle, ReactMarkdownContainer } from "@carlonicora/nextjs-jsonapi/components";
import { useSharedContext } from "@carlonicora/nextjs-jsonapi/contexts";

import { useTranslations } from "next-intl";

function LocationDetailsInternal() {
  const { location, reloadLocation } = useLocationContext();
  const t = useTranslations();
  const { title } = useSharedContext();

  if (!location) return null;

  return (
    <div className="flex w-full flex-col gap-y-2">
      <ContentTitle
        type={title.type}
        element={title.element}
        functions={title.functions}
        module={CrmModules.Location}
      />
      <AttributeElement title={t(`features.location.fields.address.label`)} value={location.address} />
      <AttributeElement title={t(`features.location.fields.description.label`)} value={location.description} />
      <AttributeElement title={t(`features.location.fields.geolocation.label`)} value={location.geolocation} />
      <AttributeElement
        title={t(`features.location.fields.is_primary.label`)}
        value={location.is_primary ? t(`generic.yes`) : t(`generic.no`)}
      />
      {location.account && (
        <AttributeElement title={t(`generic.relationships.account.label`)} value={location.account.name} />
      )}
      {location.person && (
        <AttributeElement title={t(`generic.relationships.person.label`)} value={location.person.id} />
      )}
    </div>
  );
}

export default function LocationDetails() {
  const { location } = useLocationContext();
  if (!location) return null;

  return <LocationDetailsInternal />;
}
