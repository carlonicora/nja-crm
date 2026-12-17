"use client";

import { CrmModules } from "../../crm.registry";
import { LocationFields } from "../data/LocationFields";
import { LocationInterface } from "../data/LocationInterface";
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

export const useLocationTableStructure: UseTableStructureHook<LocationInterface, LocationFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  const tableData = useMemo(() => {
    return params.data.map((location: LocationInterface) => {
      const entry: TableContent<LocationInterface> = {
        jsonApiData: location,
      };
      entry[LocationFields.locationId] = location.id;
      params.fields.forEach((field) => {
        entry[field] = location[field as keyof LocationInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<LocationFields, () => any>> = {
    [LocationFields.locationId]: () =>
      cellId({
        name: "locationId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [LocationFields.address]: () => ({
      id: "address",
      accessorKey: "address",
      header: t(`features.location.fields.address.label`),
      meta: { className: "w-full" },
      cell: ({ row }: { row: TableContent<LocationInterface> }) => {
        const location: LocationInterface = row.original.jsonApiData;
        return <span>{location.address}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [LocationFields.description]: () => ({
      id: "description",
      accessorKey: "description",
      header: t(`features.location.fields.description.label`),
      cell: ({ row }: { row: TableContent<LocationInterface> }) => {
        const location: LocationInterface = row.original.jsonApiData;
        return <span>{location.description}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [LocationFields.geolocation]: () => ({
      id: "geolocation",
      accessorKey: "geolocation",
      header: t(`features.location.fields.geolocation.label`),
      cell: ({ row }: { row: TableContent<LocationInterface> }) => {
        const location: LocationInterface = row.original.jsonApiData;
        return <span>{location.geolocation}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [LocationFields.is_primary]: () => ({
      id: "is_primary",
      accessorKey: "is_primary",
      meta: { className: "w-20 items-center" },
      header: t(`features.location.fields.is_primary.label`),
      cell: ({ row }: { row: TableContent<LocationInterface> }) => {
        const location: LocationInterface = row.original.jsonApiData;
        return <span>{location.is_primary ? <CheckIcon className="text-primary h-4 w-4" /> : ``}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [LocationFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [LocationFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    const cols = params.fields
      .map((field) => fieldColumnMap[field]?.())
      .filter((col) => col !== undefined) as ColumnDef<TableContent<LocationInterface>>[];

    if (params.context?.onEdit || params.context?.onDelete) {
      const onEdit = params.context?.onEdit as ((location: LocationInterface) => void) | undefined;
      const onDelete = params.context?.onDelete as ((id: string, label: string) => void) | undefined;
      cols.push({
        id: "actions",
        header: "",
        meta: { className: "w-12" },
        cell: ({ row }: { row: any }) => {
          const location: LocationInterface = row.original.jsonApiData;
          return (
            <div className="flex justify-end gap-0.5">
              {onEdit && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-primary h-7 w-7 opacity-0 transition-opacity [tr:hover_&]:opacity-100"
                  data-testid="location-edit"
                  onClick={() => onEdit(location)}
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
                  data-testid="location-delete"
                  onClick={() => onDelete(location.id, location.address)}
                >
                  <Trash2Icon className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          );
        },
        enableSorting: false,
        enableHiding: false,
      } as ColumnDef<TableContent<LocationInterface>>);
    }

    return cols;
  }, [params.fields, fieldColumnMap, t, generateUrl, params.context?.onDelete, params.context?.onEdit]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(CrmModules.Location, useLocationTableStructure);
