"use client";

import {
  DEFAULT_STAGE_COLOR,
  getStageColorLabel,
  getStageColorValue,
  getStageBgClass,
  STAGE_COLORS,
} from "../../../pipeline-stage/data/PipelineStageColors";
import { PipelineStageInterface } from "../../../pipeline-stage/data/PipelineStageInterface";
import { PipelineStageService } from "../../../pipeline-stage/data/PipelineStageService";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action, cn } from "@carlonicora/nextjs-jsonapi/core";
import {
  Button,
  EditorSheet,
  FieldLabel,
  FormInput,
  FormSwitch,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@carlonicora/nextjs-jsonapi/components";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";
import { CrmModules } from "../../../crm.registry";

type PipelineStageEditorProps = {
  stage?: PipelineStageInterface;
  pipelineId: string;
  propagateChanges?: (stage: PipelineStageInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function PipelineStageEditorInternal({
  stage,
  pipelineId,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: PipelineStageEditorProps) {
  const t = useTranslations();

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.string().uuid(),
        name: z.string().min(1, {
          message: t("features.pipelinestage.fields.name.error"),
        }),
        color: z.string().min(1, {
          message: t("features.pipelinestage.fields.color.error"),
        }),
        percentage: z.number().min(0).max(100),
        is_won: z.boolean().optional(),
        is_lost: z.boolean().optional(),
        is_quoted: z.boolean().optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: stage?.id || v4(),
      name: stage?.name || "",
      color: getStageColorValue(stage?.color) || DEFAULT_STAGE_COLOR,
      percentage: stage?.percentage ?? 0,
      is_won: stage?.is_won || false,
      is_lost: stage?.is_lost || false,
      is_quoted: stage?.is_quoted || false,
    }),
    [stage],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  const watchIsWon = form.watch("is_won");
  const watchIsLost = form.watch("is_lost");
  const watchIsQuoted = form.watch("is_quoted");

  useEffect(() => {
    if (watchIsWon) {
      form.setValue("is_lost", false);
      form.setValue("is_quoted", false);
    }
  }, [watchIsWon, form]);

  useEffect(() => {
    if (watchIsLost) {
      form.setValue("is_won", false);
      form.setValue("is_quoted", false);
    }
  }, [watchIsLost, form]);

  useEffect(() => {
    if (watchIsQuoted) {
      form.setValue("is_won", false);
      form.setValue("is_lost", false);
    }
  }, [watchIsQuoted, form]);

  const currentColor = form.watch("color");

  return (
    <EditorSheet
      form={form}
      entityType={t("entities.pipelinestages", { count: 1 })}
      entityName={stage?.name}
      isEdit={!!stage}
      module={CrmModules.PipelineStage}
      propagateChanges={propagateChanges}
      size="sm"
      onSubmit={async (values) => {
        const payload = {
          id: values.id,
          name: values.name,
          percentage: values.percentage,
          is_won: values.is_won,
          is_lost: values.is_lost,
          is_quoted: values.is_quoted,
          color: values.color,
          pipelineId,
        };

        return stage ? await PipelineStageService.update(payload) : await PipelineStageService.create(payload);
      }}
      onReset={() => getDefaultValues()}
      onClose={onClose}
      trigger={
        trigger ?? (
          <Button render={<div />} nativeButton={false} size="sm" variant="outline" data-testid="pipeline-stage-add">
            {t("features.pipeline.stages.add")}
          </Button>
        )
      }
      forceShow={forceShow}
      dialogOpen={dialogOpen}
      onDialogOpenChange={onDialogOpenChange}
    >
      <div className="grid grid-cols-6 gap-4">
        <div className="col-span-4">
          <FormInput
            form={form}
            id="name"
            name={t("features.pipelinestage.fields.name.label")}
            placeholder={t("features.pipelinestage.fields.name.placeholder")}
            isRequired
          />
        </div>
        <div className="col-span-2">
          <FormInput
            form={form}
            id="percentage"
            name={t("features.pipelinestage.fields.percentage.label")}
            placeholder={t("features.pipelinestage.fields.percentage.placeholder")}
            type="number"
          />
        </div>
        <div className="col-span-3 flex flex-col">
          <FieldLabel>{t("features.pipelinestage.fields.color.label")}</FieldLabel>
          <Popover>
            <PopoverTrigger
              render={
                <button
                  type="button"
                  className="bg-input/20 dark:bg-input/30 border-input flex h-7 w-full items-center gap-2 rounded-md border px-2 text-sm transition-colors md:text-xs/relaxed"
                />
              }
            >
              <div className={cn("h-4 w-4 shrink-0 rounded-full border", getStageBgClass(currentColor))} />
              <span className="text-muted-foreground">{getStageColorLabel(currentColor)}</span>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[232px]">
              <div className="grid grid-cols-10 gap-1.5">
                {STAGE_COLORS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full border transition-transform hover:scale-125",
                      color.bg,
                    )}
                    onClick={() => form.setValue("color", color.value, { shouldDirty: true })}
                  >
                    {currentColor === color.value && <CheckIcon className="h-3 w-3 text-white drop-shadow" />}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <div className="col-span-3 flex flex-col gap-1">
          <FieldLabel>{t("features.pipelinestage.fields.is_final_stage.label")}</FieldLabel>
          <div className="flex items-center gap-4">
            <FormSwitch form={form} id="is_quoted" name={t("features.pipelinestage.fields.is_quoted.label")} />
            <FormSwitch form={form} id="is_won" name={t("features.pipelinestage.fields.is_won.label")} />
            <FormSwitch form={form} id="is_lost" name={t("features.pipelinestage.fields.is_lost.label")} />
          </div>
        </div>
      </div>
    </EditorSheet>
  );
}

export default function PipelineStageEditor(props: PipelineStageEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.stage ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: CrmModules.PipelineStage, action: action, data: props.stage })) return null;

  return <PipelineStageEditorInternal {...props} />;
}
