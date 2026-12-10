"use client";

import { CrmModules } from "../../crm.registry";
import LocationDeleter from "../components/forms/LocationDeleter";
import LocationEditor from "../components/forms/LocationEditor";
import { LocationInterface } from "../data/LocationInterface";
import { LocationService } from "../data/LocationService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";

interface LocationContextType {
  location: LocationInterface | undefined;
  setLocation: (value: LocationInterface | undefined) => void;
  reloadLocation: () => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

type LocationProviderProps = {
  children: ReactNode;
  dehydratedLocation?: JsonApiHydratedDataInterface;
};

export const LocationProvider = ({ children, dehydratedLocation }: LocationProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [location, setLocation] = useState<LocationInterface | undefined>(
    dehydratedLocation ? rehydrate<LocationInterface>(CrmModules.Location, dehydratedLocation) : undefined,
  );

  const reloadLocation = async () => {
    if (!location) return;

    const freshLocation = await LocationService.findOne({ id: location.id });
    setLocation(freshLocation);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.locations`, { count: 2 }),
      href: generateUrl({ page: CrmModules.Location }),
    });

    if (location)
      response.push({
        name: location.id,
        href: generateUrl({ page: CrmModules.Location, id: location.id }),
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.locations`, { count: location ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (location) {
      functions.push(<LocationDeleter key={`LocationDeleter`} location={location} />);
      functions.push(<LocationEditor key={`LocationEditor`} location={location} propagateChanges={setLocation} />);
    } else {
      functions.push(<LocationEditor key={`LocationEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <LocationContext.Provider
        value={{
          location: location,
          setLocation: setLocation,
          reloadLocation: reloadLocation,
        }}
      >
        {children}
      </LocationContext.Provider>
    </SharedProvider>
  );
};

export const useLocationContext = (): LocationContextType => {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error("useLocationContext must be used within a LocationProvider");
  }
  return context;
};
