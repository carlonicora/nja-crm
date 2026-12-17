"use client";

import { CrmModules } from "../../../crm.registry";
import { AccountInterface } from "../../../account/data/AccountInterface";
import LocationAdder from "../forms/LocationAdder";
import LocationEditor from "../forms/LocationEditor";
import { LocationFields } from "../../data/LocationFields";
import { LocationInterface } from "../../data/LocationInterface";
import { LocationService } from "../../data/LocationService";
import "../../hooks/useLocationTableStructure";
import { PersonInterface } from "../../../person/data/PersonInterface";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent as AlertDialogContentUI,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  ContentListTable,
  errorToast,
} from "@carlonicora/nextjs-jsonapi/components";

import { useTranslations } from "next-intl";
import { ReactNode, useMemo, useState } from "react";

type LocationListProps = {
  person?: PersonInterface;
  account?: AccountInterface;
  onSaved?: () => void;
};

export default function LocationList({ person, account, onSaved }: LocationListProps) {
  const t = useTranslations();
  const { hasPermissionToModule } = useCurrentUserContext();
  const canUpdate = hasPermissionToModule({ module: CrmModules.Location, action: Action.Update });
  const canDelete = hasPermissionToModule({ module: CrmModules.Location, action: Action.Delete });
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editTarget, setEditTarget] = useState<LocationInterface | null>(null);

  const owner = person ?? account;
  const ownerLocations = person?.locations ?? account?.locations;

  // API-fetched data for standalone mode
  const apiData: DataListRetriever<LocationInterface> = useDataListRetriever({
    module: CrmModules.Location,
    retriever: (params) => LocationService.findMany(params),
    retrieverParams: {},
    ready: !owner,
  });

  // Pre-loaded data for owner (person or account) mode
  const ownerData: DataListRetriever<LocationInterface> = useMemo(
    () => ({
      ready: true,
      setReady: () => {},
      isLoaded: true,
      data: ownerLocations ?? [],
      total: ownerLocations?.length,
      search: async () => {},
      refresh: async () => {},
      addAdditionalParameter: () => {},
      removeAdditionalParameter: () => {},
      setRefreshedElement: () => {},
      removeElement: () => {},
      isSearch: false,
    }),
    [ownerLocations],
  );

  const data = owner ? ownerData : apiData;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await LocationService.delete({ locationId: deleteTarget.id });
      setDeleteTarget(null);
      if (onSaved) {
        await onSaved();
      }
    } catch (error) {
      errorToast({ title: t("generic.errors.delete"), error });
    } finally {
      setDeleting(false);
    }
  };

  // Header actions
  const functions: ReactNode[] = owner
    ? [
        <LocationAdder
          key="add-location"
          personId={person?.id}
          accountId={account?.id}
          onSaved={onSaved ?? (() => {})}
        />,
      ]
    : [<LocationEditor key="create-location" />];

  // Fields to display
  const fields = owner ? [LocationFields.address, LocationFields.is_primary] : [LocationFields.account];

  // Context for table structure (enables delete column in owner mode)
  const context = owner
    ? {
        onEdit: canUpdate ? (location: LocationInterface) => setEditTarget(location) : undefined,
        onDelete: canDelete ? (id: string, label: string) => setDeleteTarget({ id, label }) : undefined,
      }
    : undefined;

  return (
    <>
      <ContentListTable
        data={data}
        fields={fields}
        tableGeneratorType={CrmModules.Location}
        functions={functions}
        title={t(`entities.locations`, { count: 2 })}
        context={context}
      />

      {editTarget && (
        <LocationAdder
          personId={person?.id}
          accountId={account?.id}
          editItem={editTarget}
          open={!!editTarget}
          onOpenChange={(open) => {
            if (!open) setEditTarget(null);
          }}
          onSaved={() => {
            setEditTarget(null);
            if (onSaved) onSaved();
          }}
        />
      )}

      {owner && (
        <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
          <AlertDialogContentUI>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("ui.dialogs.delete_title")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("ui.dialogs.delete_description", { name: deleteTarget?.label ?? "" })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>{t("ui.buttons.cancel")}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={deleting}>
                {t("ui.buttons.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContentUI>
        </AlertDialog>
      )}
    </>
  );
}
