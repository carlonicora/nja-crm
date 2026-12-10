"use client";

import { Button, FileInput, FileUploader, FormInput, FormSelect } from "@carlonicora/nextjs-jsonapi/components";
import { UploadIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { DropzoneOptions } from "react-dropzone";

export type PersonFormContentHandle = {
  validate: () => boolean;
  getImageData: () => { file: File | null; contentType: string | null; wasReset: boolean };
  isDirty: () => boolean;
  reset: (existingImage?: string) => void;
};

type PersonFormContentProps = {
  form: any;
  fieldPrefix?: string;
  existingImage?: string;
  companyId?: string;
  showAccountSelector?: boolean;
};

const PersonFormContent = forwardRef<PersonFormContentHandle, PersonFormContentProps>(function PersonFormContent(
  { form, fieldPrefix, existingImage, companyId, showAccountSelector },
  ref,
) {
  const t = useTranslations();
  const fid = (id: string) => (fieldPrefix ? `${fieldPrefix}${id}` : id);

  const [file, setFile] = useState<File | null>(null);
  const [files, setFiles] = useState<File[] | null>(null);
  const [contentType, setContentType] = useState<string | null>(null);
  const [resetImage, setResetImage] = useState(false);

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
      form.setValue(fid("image"), `companies/${companyId}/persons/${id}/${id}.${ts}.${ext}`);
      setContentType(file.type);
    } else {
      setContentType(null);
    }
  }, [file, companyId]);

  useImperativeHandle(ref, () => ({
    validate: () => true,
    getImageData: () => ({ file, contentType, wasReset: resetImage }),
    isDirty: () => file !== null || resetImage,
    reset: () => {
      setFile(null);
      setFiles(null);
      setContentType(null);
      setResetImage(false);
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
                alt={t("features.person.fields.image.label")}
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
        <h3 className="text-sm font-semibold">{t("features.person.sections.basic_information")}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-7">
          <div className="col-span-1">
            <FormSelect
              form={form}
              id={fid("title")}
              name={t("features.person.fields.title.label")}
              placeholder={t("features.person.fields.title.placeholder")}
              allowEmpty
              values={(t.raw("features.person.fields.title.options") as string[]).map((option) => ({
                id: option,
                text: option,
              }))}
            />
          </div>
          <div className="col-span-1 md:col-span-3">
            <FormInput
              form={form}
              id={fid("first_name")}
              name={t("features.person.fields.first_name.label")}
              placeholder={t("features.person.fields.first_name.placeholder")}
              isRequired
            />
          </div>
          <div className="col-span-1 md:col-span-3">
            <FormInput
              form={form}
              id={fid("last_name")}
              name={t("features.person.fields.last_name.label")}
              placeholder={t("features.person.fields.last_name.placeholder")}
              isRequired
            />
          </div>
        </div>
        <h3 className="mt-4 text-sm font-semibold">{t("features.person.sections.role_organization")}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FormInput
            form={form}
            id={fid("role")}
            name={t("features.person.relationships.account.fields.role.label")}
            placeholder={t("features.person.relationships.account.fields.role.placeholder")}
          />
          <FormInput
            form={form}
            id={fid("department")}
            name={t("features.person.fields.department.label")}
            placeholder={t("features.person.fields.department.placeholder")}
          />
        </div>
      </div>
    </div>
  );
});

export default PersonFormContent;
