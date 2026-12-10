"use client";

import { OpportunityPipelineStageSelect } from "../components/inline/OpportunityPipelineStageSelect";
import { OpportunityFields } from "../data/OpportunityFields";
import { OpportunityInterface } from "../data/OpportunityInterface";
import {
  registerTableGenerator,
  TableContent,
  usePageUrlGenerator,
  UseTableStructureHook,
} from "@carlonicora/nextjs-jsonapi/client";
import { BlockNoteEditorContainer, cellDate, cellId, Link } from "@carlonicora/nextjs-jsonapi/components";
import { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { CrmModules } from "../../crm.registry";
import { getCrmUiConfig } from "../../config/crm.ui.config";

export const useOpportunityTableStructure: UseTableStructureHook<OpportunityInterface, OpportunityFields> = (
  params,
) => {
  const t = useTranslations();
  const { formatCurrency } = getCrmUiConfig().helpers;
  const generateUrl = usePageUrlGenerator();

  const tableData = useMemo(() => {
    return params.data.map((opportunity: OpportunityInterface) => {
      const entry: TableContent<OpportunityInterface> = {
        jsonApiData: opportunity,
      };
      entry[OpportunityFields.opportunityId] = opportunity.id;
      params.fields.forEach((field) => {
        entry[field] = opportunity[field as keyof OpportunityInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<OpportunityFields, () => any>> = {
    [OpportunityFields.opportunityId]: () =>
      cellId({
        name: "opportunityId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [OpportunityFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.opportunity.fields.name.label`),
      cell: ({ row }: { row: TableContent<OpportunityInterface> }) => {
        const opportunity: OpportunityInterface = row.original.jsonApiData;
        return (
          <Link
            href={generateUrl({ page: CrmModules.Opportunity, id: opportunity.id })}
            className="text-primary font-medium hover:underline"
          >
            {opportunity.name}
          </Link>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [OpportunityFields.value]: () => ({
      id: "value",
      accessorKey: "value",
      header: t(`features.opportunity.fields.value.label`),
      cell: ({ row }: { row: TableContent<OpportunityInterface> }) => {
        const opportunity: OpportunityInterface = row.original.jsonApiData;
        if (opportunity.value == null) return <span />;
        return <span>{formatCurrency(opportunity.value)}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [OpportunityFields.source]: () => ({
      id: "source",
      accessorKey: "source",
      header: t(`features.opportunity.fields.source.label`),
      cell: ({ row }: { row: TableContent<OpportunityInterface> }) => {
        const opportunity: OpportunityInterface = row.original.jsonApiData;
        return <span>{opportunity.source}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [OpportunityFields.notes]: () => ({
      id: "notes",
      accessorKey: "notes",
      header: t(`features.opportunity.fields.notes.label`),
      cell: ({ row }: { row: TableContent<OpportunityInterface> }) => {
        const opportunity: OpportunityInterface = row.original.jsonApiData;
        return (
          <BlockNoteEditorContainer
            id={`opportunity-notes-${opportunity.id}`}
            type="opportunity"
            initialContent={opportunity.notes}
            size="sm"
          />
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [OpportunityFields.account]: () => ({
      id: "account",
      accessorKey: "account",
      header: t(`generic.relationships.account.label`),
      cell: ({ row }: { row: TableContent<OpportunityInterface> }) => {
        const opportunity: OpportunityInterface = row.original.jsonApiData;
        return <span>{opportunity.account?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [OpportunityFields.pipelineStage]: () => ({
      id: "pipelineStage",
      accessorKey: "pipelineStage",
      header: t(`generic.relationships.pipelineStage.label`),
      cell: ({ row }: { row: TableContent<OpportunityInterface> }) => {
        const opportunity: OpportunityInterface = row.original.jsonApiData;
        const stage = opportunity.pipelineStage;
        if (!stage) return <span />;
        return (
          <OpportunityPipelineStageSelect
            opportunityId={opportunity.id}
            pipelineStage={stage}
            onStageChanged={() => params.dataRetriever?.refresh()}
          />
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [OpportunityFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [OpportunityFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
    [OpportunityFields.expected_close_date]: () =>
      cellDate({
        name: "expected_close_date",
        title: t(`features.opportunity.fields.expected_close_date.label`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<OpportunityInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(CrmModules.Opportunity, useOpportunityTableStructure);
