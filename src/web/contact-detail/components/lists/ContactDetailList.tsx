"use client";

import { CrmModules } from "../../../crm.registry";
import { AccountInterface } from "../../../account/data/AccountInterface";
import ContactDetailAdder from "../forms/ContactDetailAdder";
import ContactDetailEditor from "../forms/ContactDetailEditor";
import { ContactDetailFields } from "../../data/ContactDetailFields";
import { ContactDetailInterface } from "../../data/ContactDetailInterface";
import { ContactDetailService } from "../../data/ContactDetailService";
import "../../hooks/useContactDetailTableStructure";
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

type ContactDetailListProps = {
  person?: PersonInterface;
  account?: AccountInterface;
  onSaved?: () => void;
};

export default function ContactDetailList({ person, account, onSaved }: ContactDetailListProps) {
  const t = useTranslations();
  const { hasPermissionToModule } = useCurrentUserContext();
  const canUpdate = hasPermissionToModule({ module: CrmModules.ContactDetail, action: Action.Update });
  const canDelete = hasPermissionToModule({ module: CrmModules.ContactDetail, action: Action.Delete });
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editTarget, setEditTarget] = useState<ContactDetailInterface | null>(null);

  const owner = person ?? account;

  // API-fetched data for standalone mode
  const apiData: DataListRetriever<ContactDetailInterface> = useDataListRetriever({
    module: CrmModules.ContactDetail,
    retriever: (params) => ContactDetailService.findMany(params),
    retrieverParams: {},
    ready: !owner,
  });

  // Pre-loaded data for owner (person or account) mode
  const ownerData: DataListRetriever<ContactDetailInterface> = useMemo(
    () => ({
      ready: true,
      setReady: () => {},
      isLoaded: true,
      data: owner?.contactDetails ?? [],
      total: owner?.contactDetails?.length,
      search: async () => {},
      refresh: async () => {},
      addAdditionalParameter: () => {},
      removeAdditionalParameter: () => {},
      setRefreshedElement: () => {},
      removeElement: () => {},
      isSearch: false,
    }),
    [owner?.contactDetails],
  );

  const data = owner ? ownerData : apiData;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await ContactDetailService.delete({ contactDetailId: deleteTarget.id });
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
        <ContactDetailAdder
          key="add-contact-detail"
          personId={person?.id}
          accountId={account?.id}
          onSaved={onSaved ?? (() => {})}
        />,
      ]
    : [<ContactDetailEditor key="create-contact-detail" />];

  // Fields to display
  const fields = owner
    ? [ContactDetailFields.value, ContactDetailFields.contactDetailType, ContactDetailFields.isPrimary]
    : [];

  // Context for table structure (enables delete column in owner mode)
  const context = owner
    ? {
        onEdit: canUpdate ? (contactDetail: ContactDetailInterface) => setEditTarget(contactDetail) : undefined,
        onDelete: canDelete ? (id: string, label: string) => setDeleteTarget({ id, label }) : undefined,
      }
    : undefined;

  return (
    <>
      <ContentListTable
        data={data}
        fields={fields}
        tableGeneratorType={CrmModules.ContactDetail}
        functions={functions}
        title={t(`entities.contactdetails`, { count: 2 })}
        context={context}
      />

      {editTarget && (
        <ContactDetailAdder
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
