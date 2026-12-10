"use client";

import { CrmModules } from "../../../crm.registry";
import ContactDetailList from "../../../contact-detail/components/lists/ContactDetailList";
import LocationList from "../../../location/components/lists/LocationList";
import { usePersonContext } from "../../contexts/PersonContext";
import { PersonInterface } from "../../data/PersonInterface";
import { PersonService } from "../../data/PersonService";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { Badge, EditableAvatar, getInitials, Link } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";

import { BuildingIcon } from "lucide-react";
import { useTranslations } from "next-intl";

type PersonContentProps = {
  person: PersonInterface;
};

export function PersonContent({ person }: PersonContentProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const { reloadPerson, setPerson } = usePersonContext();
  const { company } = useCurrentUserContext();

  return (
    <div className="flex flex-col gap-y-8">
      {/* Hero Section */}
      <div className="flex items-start gap-x-6">
        <EditableAvatar
          entityId={person.id}
          companyId={company?.id ?? ""}
          module={CrmModules.Person}
          image={person.image}
          fallback={getInitials(person.first_name, person.last_name)}
          alt={`${person.first_name} ${person.last_name}`}
          patchImage={async (imageKey) => {
            const updated = await PersonService.patch({ id: person.id, image: imageKey });
            setPerson(updated);
          }}
          className="h-24 w-24"
          fallbackClassName="text-2xl"
        />
        <div className="flex flex-col gap-y-2">
          {person.title && (
            <div>
              <Badge variant="secondary">{person.title}</Badge>
            </div>
          )}
          <div className="text-lg font-semibold">{[person.first_name, person.last_name].filter(Boolean).join(" ")}</div>
          {person.department && (
            <div className="text-muted-foreground flex items-center gap-x-2 text-sm">
              <BuildingIcon className="h-4 w-4 shrink-0" />
              {person.department}
            </div>
          )}
        </div>
      </div>

      {/* Account & Role Section */}
      {person.account && (
        <div className="flex flex-col gap-y-3">
          <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {t("features.person.sections.account")}
          </h3>
          <div className="flex items-center gap-x-3">
            <Link
              href={generateUrl({ page: CrmModules.Account, id: person.account.id })}
              className="text-primary text-sm hover:underline"
            >
              {person.account.name}
            </Link>
            {person.account.role && <Badge variant="secondary">{person.account.role}</Badge>}
          </div>
        </div>
      )}

      {/* Contact Details Section - Delegated to ContactDetailList */}
      <ContactDetailList person={person} onSaved={reloadPerson} />

      {/* Locations Section - Delegated to LocationList */}
      <LocationList person={person} onSaved={reloadPerson} />
    </div>
  );
}
