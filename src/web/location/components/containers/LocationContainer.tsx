"use client";

import { CrmModules } from "../../../crm.registry";
import LocationDetails from "../details/LocationDetails";
import { useLocationContext } from "../../contexts/LocationContext";
import { LocationInterface } from "../../data/LocationInterface";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";

type LocationContainerProps = {
  location: LocationInterface;
};

function LocationContainerInternal({ location }: LocationContainerProps) {
  return (
    <RoundPageContainer module={CrmModules.Location} details={<LocationDetails />}>
      <div className="flex w-full flex-col gap-y-4">{/* Add custom content sections here */}</div>
    </RoundPageContainer>
  );
}

export default function LocationContainer() {
  const { location } = useLocationContext();
  if (!location) return null;

  return <LocationContainerInternal location={location} />;
}
