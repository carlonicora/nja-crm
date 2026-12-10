"use client";

import {
  Button,
  FileInput,
  FileUploader,
  FormBlockNote,
  FormInput,
  FormPlaceAutocomplete,
  FormSelect,
} from "@carlonicora/nextjs-jsonapi/components";
import { AccountStatusOptions } from "../../../../shared";
import { UploadIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { DropzoneOptions } from "react-dropzone";
import { getCrmConfig } from "../../../config/crm.config";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { AccountInterface } from "../../data/AccountInterface";
import AccountTypesField from "./AccountTypesField";

export type AccountFormContentHandle = {
  getImageData: () => { file: File | null; contentType: string | null; wasReset: boolean };
  getAddressComponents: () => Record<string, string>;
  isDirty: () => boolean;
  reset: (existingImage?: string) => void;
};

type AccountFormContentProps = {
  form: any;
  fieldPrefix?: string;
  existingImage?: string;
  onDescriptionEmptyChange?: (empty: boolean) => void;
  companyId?: string;
  /** The account being edited, handed to the configured form sections. */
  account?: AccountInterface;
};

const AccountFormContent = forwardRef<AccountFormContentHandle, AccountFormContentProps>(function AccountFormContent(
  { form, fieldPrefix, existingImage, onDescriptionEmptyChange, companyId, account },
  ref,
) {
  const t = useTranslations();
  const { options: currencyOptions, labels: currencyLabels } = getCrmConfig().currencies;
  const formSections = getCrmUiConfig().account?.formSections ?? [];
  const fid = (id: string) => (fieldPrefix ? `${fieldPrefix}${id}` : id);

  const [file, setFile] = useState<File | null>(null);
  const [files, setFiles] = useState<File[] | null>(null);
  const [contentType, setContentType] = useState<string | null>(null);
  const [resetImage, setResetImage] = useState(false);

  const addressComponentsRef = useRef<Record<string, string>>({});

  const dropzone = {
    multiple: false,
    maxSize: 100 * 1024 * 1024,
    preventDropOnDocument: false,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".gif", ".webp"] },
  } satisfies DropzoneOptions;

  useEffect(() => {
    if (files && files.length > 0) {
      setResetImage(false);
      setFile(files[0]);
    }
  }, [files]);

  useEffect(() => {
    if (file && companyId) {
      const id = form.getValues(fid("id"));
      const ext = file.type.split("/").pop() ?? "";
      const ts = new Date().toISOString().replace(/[-:T]/g, "").split(".")[0];
      form.setValue(fid("image"), `companies/${companyId}/accounts/${id}/${id}.${ts}.${ext}`);
      setContentType(file.type);
    } else {
      setContentType(null);
    }
  }, [file, companyId]);

  useImperativeHandle(ref, () => ({
    getImageData: () => ({ file, contentType, wasReset: resetImage }),
    getAddressComponents: () => addressComponentsRef.current,
    isDirty: () => file !== null || resetImage,
    reset: (newExistingImage?: string) => {
      setFile(null);
      setFiles(null);
      setContentType(null);
      setResetImage(false);
      addressComponentsRef.current = {};
    },
  }));

  const imageSource = file ? URL.createObjectURL(file) : existingImage || "";
  const hasImage = !resetImage && (file || existingImage);

  return (
    <div className="flex w-full gap-x-4">
      <div className="flex w-40 flex-col gap-y-4">
        <FileUploader
          value={files}
          onValueChange={setFiles}
          dropzoneOptions={dropzone}
          className="h-40 w-40 rounded-full p-0"
        >
          <FileInput className="bg-muted text-muted-foreground flex h-full w-full flex-col items-center justify-center">
            {hasImage ? (
              <Image
                src={imageSource}
                alt={t("features.account.fields.image.label")}
                width={200}
                height={200}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <UploadIcon className="my-4 h-8 w-8" />
            )}
          </FileInput>
        </FileUploader>
        {hasImage && (
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setFile(null);
              setResetImage(true);
              form.setValue(fid("image"), "");
            }}
          >
            {t("ui.buttons.remove")}
          </Button>
        )}
      </div>
      <div className="flex w-full flex-col justify-between gap-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="col-span-1 md:col-span-2">
            <FormInput
              form={form}
              id={fid("name")}
              name={t("features.account.fields.name.label")}
              placeholder={t("features.account.fields.name.placeholder")}
              isRequired
            />
          </div>
          <FormSelect
            form={form}
            id={fid("status")}
            name={t("features.account.fields.status.label")}
            placeholder={t("features.account.fields.status.placeholder")}
            allowEmpty
            values={AccountStatusOptions.map((option) => ({
              id: option,
              text: t("features.account.fields.status.value", { value: option }),
            }))}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <AccountTypesField form={form} id={fid("account_types")} />
          <FormSelect
            form={form}
            id={fid("base_currency")}
            name={t("features.account.fields.base_currency.label")}
            placeholder={t("features.account.fields.base_currency.placeholder")}
            values={currencyOptions.map((option) => ({
              id: option,
              text: `${option} - ${currencyLabels[option]}`,
            }))}
          />
          {(form.watch(fid("account_types")) ?? []).includes("supplier") && (
            <FormSelect
              form={form}
              id={fid("default_payment_terms")}
              name={t("features.account.fields.default_payment_terms.label")}
              placeholder={t("features.account.fields.default_payment_terms.placeholder")}
              allowEmpty
              values={[30, 60, 90, 120, 180].map((v) => ({
                id: v.toString(),
                text: `${v} ${t("generic.days")}`,
              }))}
            />
          )}
        </div>
        {formSections.map((FormSection, index) => (
          <FormSection key={index} form={form} record={account} fieldPrefix={fieldPrefix} />
        ))}
        <h3 className="mt-4 text-sm font-semibold">{t("features.account.sections.contact_details")}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FormInput
            form={form}
            id={fid("website")}
            name={t("features.account.fields.website.label")}
            placeholder={t("features.account.fields.website.placeholder")}
            type="link"
          />
          <div className="col-span-1 md:col-span-2">
            <FormPlaceAutocomplete
              form={form}
              id={fid("legal_address")}
              name={t("features.account.fields.legal_address.label")}
              placeholder={t("features.account.fields.legal_address.placeholder")}
              onPlaceSelect={(place) => {
                if (place.addressComponents) {
                  addressComponentsRef.current = { ...place.addressComponents };
                }
              }}
            />
          </div>
        </div>
        <h3 className="mt-4 text-sm font-semibold">{t("features.account.sections.additional_information")}</h3>
        <FormBlockNote
          form={form}
          id={fid("description")}
          name={t("features.account.fields.description.label")}
          placeholder={t("features.account.fields.description.placeholder")}
          type="account"
          onEmptyChange={onDescriptionEmptyChange}
        />
      </div>
    </div>
  );
});

export default AccountFormContent;
