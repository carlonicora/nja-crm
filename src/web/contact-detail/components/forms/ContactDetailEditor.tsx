"use client";

import { CrmModules } from "../../../crm.registry";
import { ContactDetailInput, ContactDetailInterface } from "../../data/ContactDetailInterface";
import { ContactDetailService } from "../../data/ContactDetailService";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { EditorSheet, FormInput } from "@carlonicora/nextjs-jsonapi/components";

import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";

type ContactDetailEditorProps = {
  contactDetail?: ContactDetailInterface;
  propagateChanges?: (contactDetail: ContactDetailInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function ContactDetailEditorInternal({
  contactDetail,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: ContactDetailEditorProps) {
  const router = useI18nRouter();
  const { revalidatePaths } = getCrmUiConfig().helpers;
  const t = useTranslations();

  const formSchema = z.object({
    id: z.uuidv4(),
    value: z.string().min(1, {
      message: t(`features.contactdetail.fields.value.error`),
    }),
    contactDetailType: z.any(),
    label: z.string().optional(),
    isPrimary: z.boolean().optional(),
  });

  const getDefaultValues = () => ({
    id: contactDetail?.id || v4(),
    value: contactDetail?.value || "",
    contactDetailType: contactDetail?.contactDetailType,
    label: contactDetail?.label || "",
    isPrimary: contactDetail?.isPrimary || false,
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  const isFormDirty = useCallback(() => {
    return Object.keys(form.formState.dirtyFields).length > 0;
  }, [form.formState.dirtyFields]);

  return (
    <EditorSheet
      form={form}
      entityType={t(`entities.contactdetails`, { count: 1 })}
      entityName={contactDetail?.value}
      isEdit={!!contactDetail}
      module={CrmModules.ContactDetail}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="md"
      onSubmit={async (values) => {
        const payload: ContactDetailInput = {
          id: values.id,
          value: values.value,
          contactDetailType: values.contactDetailType,
          label: values.label,
          isPrimary: values.isPrimary,
        };

        return contactDetail ? await ContactDetailService.update(payload) : await ContactDetailService.create(payload);
      }}
      onRevalidate={revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        return getDefaultValues();
      }}
      onClose={onClose}
      trigger={trigger}
      forceShow={forceShow}
      dialogOpen={dialogOpen}
      onDialogOpenChange={onDialogOpenChange}
    >
      <div className="flex flex-col justify-between gap-x-4">
        <FormInput
          form={form}
          id="value"
          name={t(`features.contactdetail.fields.value.label`)}
          placeholder={t(`features.contactdetail.fields.value.placeholder`)}
          isRequired
        />
        <FormInput
          form={form}
          id="contactDetailType"
          name={t(`features.contactdetail.fields.contactDetailType.label`)}
          placeholder={t(`features.contactdetail.fields.contactDetailType.placeholder`)}
          isRequired
        />
        <FormInput
          form={form}
          id="label"
          name={t(`features.contactdetail.fields.label.label`)}
          placeholder={t(`features.contactdetail.fields.label.placeholder`)}
        />
        <FormInput
          form={form}
          id="isPrimary"
          name={t(`features.contactdetail.fields.isPrimary.label`)}
          placeholder={t(`features.contactdetail.fields.isPrimary.placeholder`)}
        />
      </div>
    </EditorSheet>
  );
}

export default function ContactDetailEditor(props: ContactDetailEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.contactDetail ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: CrmModules.ContactDetail, action: action, data: props.contactDetail }))
    return null;

  return <ContactDetailEditorInternal {...props} />;
}
