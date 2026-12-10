"use client";

import { CrmModules } from "../../crm.registry";
import ContactDetailDeleter from "../components/forms/ContactDetailDeleter";
import ContactDetailEditor from "../components/forms/ContactDetailEditor";
import { ContactDetailInterface } from "../data/ContactDetailInterface";
import { ContactDetailService } from "../data/ContactDetailService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";

interface ContactDetailContextType {
  contactDetail: ContactDetailInterface | undefined;
  setContactDetail: (value: ContactDetailInterface | undefined) => void;
  reloadContactDetail: () => Promise<void>;
}

const ContactDetailContext = createContext<ContactDetailContextType | undefined>(undefined);

type ContactDetailProviderProps = {
  children: ReactNode;
  dehydratedContactDetail?: JsonApiHydratedDataInterface;
};

export const ContactDetailProvider = ({ children, dehydratedContactDetail }: ContactDetailProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [contactDetail, setContactDetail] = useState<ContactDetailInterface | undefined>(
    dehydratedContactDetail
      ? rehydrate<ContactDetailInterface>(CrmModules.ContactDetail, dehydratedContactDetail)
      : undefined,
  );

  const reloadContactDetail = async () => {
    if (!contactDetail) return;

    const freshContactDetail = await ContactDetailService.findOne({ id: contactDetail.id });
    setContactDetail(freshContactDetail);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.contactdetails`, { count: 2 }),
      href: generateUrl({ page: CrmModules.ContactDetail }),
    });

    if (contactDetail)
      response.push({
        name: contactDetail.id,
        href: generateUrl({ page: CrmModules.ContactDetail, id: contactDetail.id }),
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.contactdetails`, { count: contactDetail ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (contactDetail) {
      functions.push(<ContactDetailDeleter key={`ContactDetailDeleter`} contactDetail={contactDetail} />);
      functions.push(
        <ContactDetailEditor
          key={`ContactDetailEditor`}
          contactDetail={contactDetail}
          propagateChanges={setContactDetail}
        />,
      );
    } else {
      functions.push(<ContactDetailEditor key={`ContactDetailEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <ContactDetailContext.Provider
        value={{
          contactDetail: contactDetail,
          setContactDetail: setContactDetail,
          reloadContactDetail: reloadContactDetail,
        }}
      >
        {children}
      </ContactDetailContext.Provider>
    </SharedProvider>
  );
};

export const useContactDetailContext = (): ContactDetailContextType => {
  const context = useContext(ContactDetailContext);
  if (context === undefined) {
    throw new Error("useContactDetailContext must be used within a ContactDetailProvider");
  }
  return context;
};
