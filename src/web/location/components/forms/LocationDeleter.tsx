"use client";

import { CrmModules } from "../../../crm.registry";
import { LocationInterface } from "../../data/LocationInterface";
import { LocationService } from "../../data/LocationService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";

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
  const { hasPermissionToModule } = useCurrentUserContext();

  if (!hasPermissionToModule({ module: CrmModules.Location, action: Action.Delete, data: props.location })) return null;

  return <LocationDeleterInternal {...props} />;
}
