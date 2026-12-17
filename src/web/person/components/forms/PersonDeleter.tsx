"use client";

import { CrmModules } from "../../../crm.registry";
import { PersonInterface } from "../../data/PersonInterface";
import { PersonService } from "../../data/PersonService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";

import { useTranslations } from "next-intl";

type PersonDeleterProps = {
  person: PersonInterface;
};

function PersonDeleterInternal({ person }: PersonDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!person) return null;

  return (
    <CommonDeleter
      type={`persons`}
      testId="person-delete"
      deleteFunction={() => PersonService.delete({ personId: person.id })}
      redirectTo={generateUrl({ page: CrmModules.Person })}
    />
  );
}

export default function PersonDeleter(props: PersonDeleterProps) {
  const { hasPermissionToModule } = useCurrentUserContext();

  if (!hasPermissionToModule({ module: CrmModules.Person, action: Action.Delete, data: props.person })) return null;

  return <PersonDeleterInternal {...props} />;
}
