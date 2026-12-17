"use client";

import { CrmModules } from "../../crm.registry";
import { ContactDetailFields } from "../data/ContactDetailFields";
import { ContactDetailInterface } from "../data/ContactDetailInterface";
import {
  registerTableGenerator,
  TableContent,
  usePageUrlGenerator,
  UseTableStructureHook,
} from "@carlonicora/nextjs-jsonapi/client";
import { Button, cellDate, cellId } from "@carlonicora/nextjs-jsonapi/components";

import { ColumnDef } from "@tanstack/react-table";
import { CheckIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

export const useContactDetailTableStructure: UseTableStructureHook<ContactDetailInterface, ContactDetailFields> = (
  params,
) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  const tableData = useMemo(() => {
    return params.data.map((contactDetail: ContactDetailInterface) => {
      const entry: TableContent<ContactDetailInterface> = {
        jsonApiData: contactDetail,
      };
      entry[ContactDetailFields.contactDetailId] = contactDetail.id;
      params.fields.forEach((field) => {
        entry[field] = contactDetail[field as keyof ContactDetailInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<ContactDetailFields, () => any>> = {
    [ContactDetailFields.contactDetailId]: () =>
      cellId({
        name: "contactDetailId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [ContactDetailFields.value]: () => ({
      id: "value",
      accessorKey: "value",
      header: t(`features.contactdetail.fields.value.label`),
      meta: { className: "w-full" },
      cell: ({ row }: { row: TableContent<ContactDetailInterface> }) => {
        const contactDetail: ContactDetailInterface = row.original.jsonApiData;
        return <span>{contactDetail.value}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ContactDetailFields.label]: () => ({
      id: "label",
      accessorKey: "label",
      header: t(`features.contactdetail.fields.label.label`),
      cell: ({ row }: { row: TableContent<ContactDetailInterface> }) => {
        const contactDetail: ContactDetailInterface = row.original.jsonApiData;
        return <span>{contactDetail.label}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ContactDetailFields.isPrimary]: () => ({
      id: "isPrimary",
      accessorKey: "isPrimary",
      header: t(`features.contactdetail.fields.isPrimary.label`),
      cell: ({ row }: { row: TableContent<ContactDetailInterface> }) => {
        const contactDetail: ContactDetailInterface = row.original.jsonApiData;
        return <span>{contactDetail.isPrimary ? <CheckIcon className="text-primary h-4 w-4" /> : ``}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ContactDetailFields.contactDetailType]: () => ({
      id: "contactDetailType",
      accessorKey: "contactDetailType",
      header: t(`features.contactdetail.fields.contactDetailType.label`),
      cell: ({ row }: { row: TableContent<ContactDetailInterface> }) => {
        const contactDetail: ContactDetailInterface = row.original.jsonApiData;
        const type = contactDetail.contactDetailType;
        if (!type) return <span />;
        const label = Array.isArray(type) ? type[0] : type;
        return <span>{label ? t("features.contactdetail.fields.contactDetailType.value", { value: label }) : ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ContactDetailFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [ContactDetailFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    const cols = params.fields
      .map((field) => fieldColumnMap[field]?.())
      .filter((col) => col !== undefined) as ColumnDef<TableContent<ContactDetailInterface>>[];

    if (params.context?.onEdit || params.context?.onDelete) {
      const onEdit = params.context?.onEdit as ((contactDetail: ContactDetailInterface) => void) | undefined;
      const onDelete = params.context?.onDelete as ((id: string, label: string) => void) | undefined;
      cols.push({
        id: "actions",
        header: "",
        meta: { className: "w-12" },
        cell: ({ row }: { row: any }) => {
          const contactDetail: ContactDetailInterface = row.original.jsonApiData;
          return (
            <div className="flex justify-end gap-0.5">
              {onEdit && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-primary h-7 w-7 opacity-0 transition-opacity [tr:hover_&]:opacity-100"
                  data-testid="contact-detail-edit"
                  onClick={() => onEdit(contactDetail)}
                >
                  <PencilIcon className="h-3.5 w-3.5" />
                </Button>
              )}
              {onDelete && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive h-7 w-7 opacity-0 transition-opacity [tr:hover_&]:opacity-100"
                  data-testid="contact-detail-delete"
                  onClick={() => onDelete(contactDetail.id, contactDetail.value)}
                >
                  <Trash2Icon className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          );
        },
        enableSorting: false,
        enableHiding: false,
      } as ColumnDef<TableContent<ContactDetailInterface>>);
    }

    return cols;
  }, [params.fields, fieldColumnMap, t, generateUrl, params.context?.onDelete, params.context?.onEdit]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(CrmModules.ContactDetail, useContactDetailTableStructure);
