"use client";

import { CrmModules } from "../../../crm.registry";
import { LocationInterface } from "../../data/LocationInterface";
import { LocationService } from "../../data/LocationService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";

type LocationDeleterProps = {
  location: LocationInterface;
};

function LocationDeleterInternal({ location }: LocationDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!location) return null;

  return (
    <CommonDeleter
      type={`locations`}
      deleteFunction={() => LocationService.delete({ locationId: location.id })}
      redirectTo={generateUrl({ page: CrmModules.Location })}
    />
  );
}

export default function LocationDeleter(props: LocationDeleterProps) {
  return <LocationDeleterInternal {...props} />;
}
