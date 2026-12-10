"use client";

import OpportunityDeleter from "../components/forms/OpportunityDeleter";
import OpportunityEditor from "../components/forms/OpportunityEditor";
import { OpportunityInterface } from "../data/OpportunityInterface";
import { OpportunityService } from "../data/OpportunityService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";
import { CrmModules } from "../../crm.registry";

interface OpportunityContextType {
  opportunity: OpportunityInterface | undefined;
  setOpportunity: (value: OpportunityInterface | undefined) => void;
  reloadOpportunity: () => Promise<void>;
}

const OpportunityContext = createContext<OpportunityContextType | undefined>(undefined);

type OpportunityProviderProps = {
  children: ReactNode;
  dehydratedOpportunity?: JsonApiHydratedDataInterface;
};

export const OpportunityProvider = ({ children, dehydratedOpportunity }: OpportunityProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [opportunity, setOpportunity] = useState<OpportunityInterface | undefined>(
    dehydratedOpportunity ? rehydrate<OpportunityInterface>(CrmModules.Opportunity, dehydratedOpportunity) : undefined,
  );

  const reloadOpportunity = async () => {
    if (!opportunity) return;

    const freshOpportunity = await OpportunityService.findOne({ id: opportunity.id });
    setOpportunity(freshOpportunity);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.opportunities`, { count: 2 }),
      href: generateUrl({ page: CrmModules.Opportunity }),
    });

    if (opportunity)
      response.push({
        name: opportunity.name,
        href: generateUrl({ page: CrmModules.Opportunity, id: opportunity.id }),
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.opportunities`, { count: opportunity ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (opportunity) {
      response.element = opportunity.name;

      functions.push(<OpportunityDeleter key={`OpportunityDeleter`} opportunity={opportunity} />);
      functions.push(
        <OpportunityEditor key={`OpportunityEditor`} opportunity={opportunity} propagateChanges={setOpportunity} />,
      );
    } else {
      functions.push(<OpportunityEditor key={`OpportunityEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <OpportunityContext.Provider
        value={{
          opportunity: opportunity,
          setOpportunity: setOpportunity,
          reloadOpportunity: reloadOpportunity,
        }}
      >
        {children}
      </OpportunityContext.Provider>
    </SharedProvider>
  );
};

export const useOpportunityContext = (): OpportunityContextType => {
  const context = useContext(OpportunityContext);
  if (context === undefined) {
    throw new Error("useOpportunityContext must be used within a OpportunityProvider");
  }
  return context;
};
