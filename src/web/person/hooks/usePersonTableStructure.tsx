"use client";

import { CrmModules } from "../../crm.registry";
import { PersonFields } from "../data/PersonFields";
import { PersonInterface } from "../data/PersonInterface";
import {
  registerTableGenerator,
  TableContent,
  usePageUrlGenerator,
  UseTableStructureHook,
} from "@carlonicora/nextjs-jsonapi/client";
import { cellDate, cellId, Link, TableCellAvatar } from "@carlonicora/nextjs-jsonapi/components";

import { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

export const usePersonTableStructure: UseTableStructureHook<PersonInterface, PersonFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  const tableData = useMemo(() => {
    return params.data.map((person: PersonInterface) => {
      const entry: TableContent<PersonInterface> = {
        jsonApiData: person,
      };
      entry[PersonFields.personId] = person.id;
      params.fields.forEach((field) => {
        if (field === PersonFields.account) return;
        entry[field] = person[field as keyof PersonInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<PersonFields, () => any>> = {
    [PersonFields.personId]: () =>
      cellId({
        name: "personId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [PersonFields.title]: () => ({
      id: "title",
      accessorKey: "title",
      header: t(`features.person.fields.title.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        return <span>{person.title}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.person.fields.name.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        return (
          <Link
            href={generateUrl({ page: CrmModules.Person, id: person.id })}
            className="text-primary flex h-10 items-center gap-x-2 font-medium hover:underline"
          >
            <TableCellAvatar image={person.image} name={person.name} />
            {person.name}
          </Link>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.first_name]: () => ({
      id: "first_name",
      accessorKey: "first_name",
      header: t(`features.person.fields.first_name.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        return <span>{person.first_name}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.last_name]: () => ({
      id: "last_name",
      accessorKey: "last_name",
      header: t(`features.person.fields.last_name.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        return <span>{person.last_name}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.image]: () => ({
      id: "image",
      accessorKey: "image",
      header: t(`features.person.fields.image.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        return <span>{person.image}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.department]: () => ({
      id: "department",
      accessorKey: "department",
      header: t(`features.person.fields.department.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        return <span>{person.department}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.account]: () => ({
      id: "account",
      accessorKey: "account",
      header: t(`features.person.relationships.account.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        try {
          return (
            <Link
              href={generateUrl({ page: CrmModules.Account, id: person.account.id })}
              className="text-primary font-medium hover:underline"
            >
              {person.account.name}
            </Link>
          );
        } catch {
          return <span>-</span>;
        }
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.role]: () => ({
      id: "role",
      accessorKey: "role",
      header: t(`features.person.fields.role.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        return <span>{person.role}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.primaryEmail]: () => ({
      id: "primaryEmail",
      accessorKey: "primaryEmail",
      header: t(`features.person.fields.primaryEmail.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        const email = person.contactDetails?.find((cd) => cd.contactDetailType?.includes("email") && cd.isPrimary);
        return <span>{email?.value ?? "-"}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.primaryPhone]: () => ({
      id: "primaryPhone",
      accessorKey: "primaryPhone",
      header: t(`features.person.fields.primaryPhone.label`),
      cell: ({ row }: { row: TableContent<PersonInterface> }) => {
        const person: PersonInterface = row.original.jsonApiData;
        const phone = person.contactDetails?.find((cd) => cd.contactDetailType?.includes("phone") && cd.isPrimary);
        return <span>{phone?.value ?? "-"}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PersonFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [PersonFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<PersonInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(CrmModules.Person, usePersonTableStructure);
