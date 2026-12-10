"use client";

import { PipelineStageService } from "../../../pipeline-stage/data/PipelineStageService";
import { PipelineInput, PipelineInterface } from "../../data/PipelineInterface";
import { PipelineService } from "../../data/PipelineService";
import { EditorSheet, FormInput, FormSelect } from "@carlonicora/nextjs-jsonapi/components";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback, useMemo } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";
import { CrmModules } from "../../../crm.registry";
import { getCrmConfig } from "../../../config/crm.config";
import { getCrmUiConfig } from "../../../config/crm.ui.config";

type PipelineEditorProps = {
  pipeline?: PipelineInterface;
  propagateChanges?: (pipeline: PipelineInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function PipelineEditorInternal({
  pipeline,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: PipelineEditorProps) {
  const router = useI18nRouter();
  const t = useTranslations();
  const { revalidatePaths } = getCrmUiConfig().helpers;
  const { options: CurrencyOptions, labels: CurrencyLabels } = getCrmConfig().currencies;

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, {
          message: t("features.pipeline.fields.name.error"),
        }),
        currency: z.string().optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: pipeline?.id || v4(),
      name: pipeline?.name || "",
      currency: pipeline?.currency || "EUR",
    }),
    [pipeline],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  const { dirtyFields } = form.formState;

  const isFormDirty = useCallback(() => {
    return Object.keys(dirtyFields).length > 0;
  }, [dirtyFields]);

  return (
    <EditorSheet
      form={form}
      entityType={t("entities.pipelines", { count: 1 })}
      entityName={pipeline?.name}
      isEdit={!!pipeline}
      module={CrmModules.Pipeline}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="lg"
      onSubmit={async (values) => {
        const payload: PipelineInput = {
          id: values.id,
          name: values.name,
          currency: values.currency,
        };

        const updatedPipeline = pipeline
          ? await PipelineService.update(payload)
          : await PipelineService.create(payload);

        if (!pipeline) {
          const defaultStages = [
            { name: t("features.pipeline.defaultStages.qualification"), percentage: 10, color: "#6366f1" },
            { name: t("features.pipeline.defaultStages.meeting"), percentage: 30, color: "#3b82f6" },
            { name: t("features.pipeline.defaultStages.proposal"), percentage: 50, color: "#f59e0b" },
            { name: t("features.pipeline.defaultStages.negotiation"), percentage: 70, color: "#8b5cf6" },
            { name: t("features.pipeline.defaultStages.won"), percentage: 100, color: "#10b981", is_won: true },
            { name: t("features.pipeline.defaultStages.lost"), percentage: 0, color: "#ef4444", is_lost: true },
          ];
          await Promise.allSettled(
            defaultStages.map((stage) =>
              PipelineStageService.create({ id: v4(), pipelineId: updatedPipeline.id, ...stage }),
            ),
          );
        }

        return updatedPipeline;
      }}
      onRevalidate={(url) => revalidatePaths(url)}
      onNavigate={(url) => router.push(url)}
      onReset={() => getDefaultValues()}
      onClose={onClose}
      trigger={trigger}
      forceShow={forceShow}
      dialogOpen={dialogOpen}
      onDialogOpenChange={onDialogOpenChange}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="col-span-1 md:col-span-3">
          <FormInput
            form={form}
            id="name"
            name={t("features.pipeline.fields.name.label")}
            placeholder={t("features.pipeline.fields.name.placeholder")}
            isRequired
          />
        </div>
        <FormSelect
          form={form}
          id="currency"
          name={t("features.pipeline.fields.currency.label")}
          placeholder={t("features.pipeline.fields.currency.placeholder")}
          allowEmpty
          values={CurrencyOptions.map((code) => ({
            id: code,
            text: `${code} — ${CurrencyLabels[code]}`,
          }))}
        />
      </div>
    </EditorSheet>
  );
}

export default function PipelineEditor(props: PipelineEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.pipeline ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: CrmModules.Pipeline, action, data: props.pipeline })) return null;

  return <PipelineEditorInternal {...props} />;
}
