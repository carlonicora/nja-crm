"use client";

import { CrmModules } from "../../crm.registry";
import { AccountCrmStatusSelect } from "../components/inline/AccountCrmStatusSelect";
import { AccountFields } from "../data/AccountFields";
import { AccountInterface } from "../data/AccountInterface";
import {
  registerTableGenerator,
  TableContent,
  usePageUrlGenerator,
  UseTableStructureHook,
} from "@carlonicora/nextjs-jsonapi/client";
import {
  BlockNoteEditorContainer,
  cellDate,
  cellId,
  Link,
  TableCellAvatar,
} from "@carlonicora/nextjs-jsonapi/components";

import { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

export const useAccountTableStructure: UseTableStructureHook<AccountInterface, AccountFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  const tableData = useMemo(() => {
    return params.data.map((account: AccountInterface) => {
      const entry: TableContent<AccountInterface> = {
        jsonApiData: account,
      };
      entry[AccountFields.accountId] = account.id;
      params.fields.forEach((field) => {
        entry[field] = account[field as keyof AccountInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<AccountFields, () => any>> = {
    [AccountFields.accountId]: () =>
      cellId({
        name: "accountId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [AccountFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.account.fields.name.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return (
          <Link
            href={generateUrl({ page: CrmModules.Account, id: account.id })}
            className="text-primary flex h-10 items-center gap-x-2 font-medium hover:underline"
          >
            <TableCellAvatar image={account.image} name={account.name} />
            {account.name}
          </Link>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.description]: () => ({
      id: "description",
      accessorKey: "description",
      header: t(`features.account.fields.description.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return (
          <BlockNoteEditorContainer
            id={`account-description-${account.id}`}
            type="account"
            initialContent={account.description}
            size="sm"
          />
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.website]: () => ({
      id: "website",
      accessorKey: "website",
      header: t(`features.account.fields.website.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return <span>{account.website}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.legal_address]: () => ({
      id: "legal_address",
      accessorKey: "legal_address",
      header: t(`features.account.fields.legal_address.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return <span>{account.legal_address}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.image]: () => ({
      id: "image",
      accessorKey: "image",
      header: t(`features.account.fields.image.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return <span>{account.image}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.account_types]: () => ({
      id: "account_types",
      accessorKey: "account_types",
      header: t(`features.account.fields.account_types.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return (
          <span>
            {account.account_types
              .map((role) => t(`features.account.fields.account_types.value`, { value: role }))
              .join(", ")}
          </span>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.status]: () => ({
      id: "status",
      accessorKey: "status",
      header: t(`features.account.fields.status.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return <AccountCrmStatusSelect accountId={account.id} status={account.status} />;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.industry]: () => ({
      id: "industry",
      accessorKey: "industry",
      header: t(`features.account.fields.industry.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return <span>{account.industry}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.default_payment_terms]: () => ({
      id: "default_payment_terms",
      accessorKey: "default_payment_terms",
      header: t(`features.account.fields.default_payment_terms.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return (
          <span>
            {account.default_payment_terms > 0 ? `${account.default_payment_terms} ${t("generic.days")}` : ""}
          </span>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.base_currency]: () => ({
      id: "base_currency",
      accessorKey: "base_currency",
      header: t(`features.account.fields.base_currency.label`),
      cell: ({ row }: { row: TableContent<AccountInterface> }) => {
        const account: AccountInterface = row.original.jsonApiData;
        return <span>{account.base_currency}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccountFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [AccountFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<AccountInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(CrmModules.Account, useAccountTableStructure);
