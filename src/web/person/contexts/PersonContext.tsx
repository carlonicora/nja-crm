"use client";

import { CrmModules } from "../../crm.registry";
import PersonDeleter from "../components/forms/PersonDeleter";
import PersonEditor from "../components/forms/PersonEditor";
import { PersonInterface } from "../data/PersonInterface";
import { PersonService } from "../data/PersonService";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";

interface PersonContextType {
  person: PersonInterface | undefined;
  setPerson: (value: PersonInterface | undefined) => void;
  reloadPerson: () => Promise<void>;
}

const PersonContext = createContext<PersonContextType | undefined>(undefined);

type PersonProviderProps = {
  children: ReactNode;
  dehydratedPerson?: JsonApiHydratedDataInterface;
};

export const PersonProvider = ({ children, dehydratedPerson }: PersonProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [person, setPerson] = useState<PersonInterface | undefined>(
    dehydratedPerson ? rehydrate<PersonInterface>(CrmModules.Person, dehydratedPerson) : undefined,
  );

  const reloadPerson = async () => {
    if (!person) return;

    const freshPerson = await PersonService.findOne({ id: person.id });
    setPerson(freshPerson);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    if (person) {
      response.push({
        name: t(`entities.accounts`, { count: 2 }),
        href: generateUrl({ page: CrmModules.Account }),
      });
      response.push({
        name: person.account.name,
        href: generateUrl({ page: CrmModules.Account, id: person.account.id }),
      });
    }

    response.push({
      name: t(`entities.persons`, { count: 2 }),
      href: generateUrl({ page: CrmModules.Person }),
    });

    if (person)
      response.push({
        name: person.name,
        href: generateUrl({ page: CrmModules.Person, id: person.id }),
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.persons`, { count: person ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (person) {
      response.element = person.name;

      functions.push(<PersonDeleter key={`PersonDeleter`} person={person} />);
      functions.push(<PersonEditor key={`PersonEditor`} person={person} propagateChanges={setPerson} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <PersonContext.Provider
        value={{
          person: person,
          setPerson: setPerson,
          reloadPerson: reloadPerson,
        }}
      >
        {children}
      </PersonContext.Provider>
    </SharedProvider>
  );
};

export const usePersonContext = (): PersonContextType => {
  const context = useContext(PersonContext);
  if (context === undefined) {
    throw new Error("usePersonContext must be used within a PersonProvider");
  }
  return context;
};
