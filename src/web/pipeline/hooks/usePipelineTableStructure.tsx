"use client";

import PipelineStageDots from "../components/PipelineStageDots";
import { PipelineFields } from "../data/PipelineFields";
import { PipelineInterface } from "../data/PipelineInterface";
import {
  registerTableGenerator,
  TableContent,
  usePageUrlGenerator,
  UseTableStructureHook,
} from "@carlonicora/nextjs-jsonapi/client";
import { cellDate, cellId, Link } from "@carlonicora/nextjs-jsonapi/components";
import { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { CrmModules } from "../../crm.registry";

export const usePipelineTableStructure: UseTableStructureHook<PipelineInterface, PipelineFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  const tableData = useMemo(() => {
    return params.data.map((pipeline: PipelineInterface) => {
      const entry: TableContent<PipelineInterface> = {
        jsonApiData: pipeline,
      };
      entry[PipelineFields.pipelineId] = pipeline.id;
      params.fields.forEach((field) => {
        entry[field] = pipeline[field as keyof PipelineInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<PipelineFields, () => any>> = {
    [PipelineFields.pipelineId]: () =>
      cellId({
        name: "pipelineId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [PipelineFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.pipeline.fields.name.label`),
      cell: ({ row }: { row: TableContent<PipelineInterface> }) => {
        const pipeline: PipelineInterface = row.original.jsonApiData;
        return (
          <Link
            href={generateUrl({ page: CrmModules.Pipeline, id: pipeline.id })}
            className="text-primary font-medium hover:underline"
          >
            {pipeline.name}
          </Link>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PipelineFields.currency]: () => ({
      id: "currency",
      accessorKey: "currency",
      header: t(`features.pipeline.fields.currency.label`),
      cell: ({ row }: { row: TableContent<PipelineInterface> }) => {
        const pipeline: PipelineInterface = row.original.jsonApiData;
        return <span>{pipeline.currency}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PipelineFields.stages]: () => ({
      id: "stages",
      accessorKey: "stages",
      header: t(`features.pipeline.stages.title`),
      cell: ({ row }: { row: TableContent<PipelineInterface> }) => {
        const pipeline: PipelineInterface = row.original.jsonApiData;
        return <PipelineStageDots pipelineId={pipeline.id} />;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [PipelineFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [PipelineFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<PipelineInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(CrmModules.Pipeline, usePipelineTableStructure);
