"use client";

import { CrmModules } from "../../../crm.registry";
import { PersonInterface } from "../../data/PersonInterface";
import { PersonService } from "../../data/PersonService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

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
      deleteFunction={() => PersonService.delete({ personId: person.id })}
      redirectTo={generateUrl({ page: CrmModules.Person })}
    />
  );
}

export default function PersonDeleter(props: PersonDeleterProps) {
  return <PersonDeleterInternal {...props} />;
}
