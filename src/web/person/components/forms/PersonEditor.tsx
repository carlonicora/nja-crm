"use client";

import { CrmModules } from "../../../crm.registry";
import type { CrmTranslate } from "../../../config/crm.ui.config";
import { AccountSummaryCard } from "../../../account/components/details/AccountSummaryCard";
import { AccountInput, AccountInterface } from "../../../account/data/AccountInterface";
import { AccountService } from "../../../account/data/AccountService";
import AccountSelector from "../../../account/components/forms/AccountSelector";
import { ContactDetailInput } from "../../../contact-detail/data/ContactDetailInterface";
import { ContactDetailService } from "../../../contact-detail/data/ContactDetailService";
import { LocationInput } from "../../../location/data/LocationInterface";
import { LocationService } from "../../../location/data/LocationService";
import PersonContactDetailsStep, { PersonContactDetailsHandle } from "./PersonContactDetailsStep";
import { PersonInput, PersonInterface } from "../../data/PersonInterface";
import { PersonService } from "../../data/PersonService";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import {
  Button,
  EditorSheet,
  errorToast,
  FileInput,
  FileUploader,
  FormBlockNote,
  FormInput,
  FormPlaceAutocomplete,
  FormSelect,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action, S3Service } from "@carlonicora/nextjs-jsonapi/core";
import { entityObjectSchema } from "@carlonicora/nextjs-jsonapi/core";
import { AccountRoleOptions } from "../../../../shared";
import { Checkbox, Label } from "@carlonicora/nextjs-jsonapi/components";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, UploadIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DropzoneOptions } from "react-dropzone";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";

type PersonEditorProps = {
  person?: PersonInterface;
  account?: AccountInterface;
  propagateChanges?: (person: PersonInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function StepIndicator({
  currentStep,
  onStepClick,
  t,
}: {
  currentStep: number;
  onStepClick: (step: number) => void;
  t: CrmTranslate;
}) {
  const steps = [
    { number: 1, label: t("features.person.wizard.step_account") },
    { number: 2, label: t("features.person.wizard.step_person") },
    { number: 3, label: t("features.person.wizard.step_contact_details") },
  ];

  return (
    <div className="mb-6 flex items-center justify-center gap-x-4">
      {steps.map((step, index) => (
        <div key={step.number} className="flex items-center gap-x-2">
          {index > 0 && <div className="bg-border h-px w-8" />}
          <button
            type="button"
            onClick={() => onStepClick(step.number)}
            className={`flex items-center gap-x-2 rounded-full px-3 py-1 text-sm font-medium transition-colors ${
              currentStep === step.number
                ? "bg-primary text-primary-foreground"
                : currentStep > step.number
                  ? "bg-primary/20 text-primary cursor-pointer"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {currentStep > step.number ? <CheckIcon className="h-4 w-4" /> : <span>{step.number}</span>}
            {step.label}
          </button>
        </div>
      ))}
    </div>
  );
}

function PersonEditorInternal({
  person,
  account: accountProp,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: PersonEditorProps) {
  const router = useI18nRouter();
  const { revalidatePaths } = getCrmUiConfig().helpers;
  const { company } = useCurrentUserContext();
  const t = useTranslations();

  const isEditMode = !!person;
  const [currentStep, setCurrentStep] = useState(1);
  const [accountMode, setAccountMode] = useState<"select" | "create">("select");
  const [selectedAccount, setSelectedAccount] = useState<AccountInterface | undefined>(accountProp ?? person?.account);

  const [personFile, setPersonFile] = useState<File | null>(null);
  const [personFiles, setPersonFiles] = useState<File[] | null>(null);
  const [personContentType, setPersonContentType] = useState<string | null>(null);
  const [resetPersonImage, setResetPersonImage] = useState(false);

  const [accountFile, setAccountFile] = useState<File | null>(null);
  const [accountFiles, setAccountFiles] = useState<File[] | null>(null);
  const [accountContentType, setAccountContentType] = useState<string | null>(null);
  const [resetAccountImage, setResetAccountImage] = useState(false);
  const [isAccountDescriptionEmpty, setIsAccountDescriptionEmpty] = useState(true);

  const contactDetailsRef = useRef<PersonContactDetailsHandle>(null);

  const dropzone = {
    multiple: false,
    maxSize: 100 * 1024 * 1024,
    preventDropOnDocument: false,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".gif", ".webp"] },
  } satisfies DropzoneOptions;

  useEffect(() => {
    if (personFiles && personFiles.length > 0) {
      setResetPersonImage(false);
      setPersonFile(personFiles[0]);
    }
  }, [personFiles]);

  useEffect(() => {
    if (personFile && company) {
      const id = form.getValues("id");
      const ext = personFile.type.split("/").pop() ?? "";
      const ts = new Date().toISOString().replace(/[-:T]/g, "").split(".")[0];
      form.setValue("image", `companies/${company.id}/persons/${id}/${id}.${ts}.${ext}`);
      setPersonContentType(personFile.type);
    } else {
      setPersonContentType(null);
    }
  }, [personFile, company]);

  useEffect(() => {
    if (accountFiles && accountFiles.length > 0) {
      setResetAccountImage(false);
      setAccountFile(accountFiles[0]);
    }
  }, [accountFiles]);

  useEffect(() => {
    if (accountFile && company) {
      const id = form.getValues("newAccount_id");
      const ext = accountFile.type.split("/").pop() ?? "";
      const ts = new Date().toISOString().replace(/[-:T]/g, "").split(".")[0];
      form.setValue("newAccount_image", `companies/${company.id}/accounts/${id}/${id}.${ts}.${ext}`);
      setAccountContentType(accountFile.type);
    } else {
      setAccountContentType(null);
    }
  }, [accountFile, company]);

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        title: z.string().optional(),
        first_name: z.string().min(1, { message: t("features.person.fields.first_name.error") }),
        last_name: z.string().min(1, { message: t("features.person.fields.last_name.error") }),
        image: z.string().optional(),
        department: z.string().optional(),
        account: entityObjectSchema.refine((data) => data.id && data.id.length > 0, {
          message: t("features.person.relationships.account.error"),
        }),
        role: z.string().optional(),
        newAccount_id: z.uuidv4(),
        newAccount_name: z.string().optional(),
        newAccount_description: z.any().optional(),
        newAccount_website: z.string().optional(),
        newAccount_legal_address: z.string().optional(),
        newAccount_image: z.string().optional(),
        newAccount_account_types: z.array(z.string()).optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(() => {
    return {
      id: person?.id || v4(),
      title: person?.title || "",
      first_name: person?.first_name || "",
      last_name: person?.last_name || "",
      image: person?.image || "",
      department: person?.department || "",
      account: person?.account
        ? { id: person.account.id, name: person.account.name }
        : accountProp
          ? { id: accountProp.id, name: accountProp.name }
          : undefined,
      role: person?.account?.role ?? "",
      newAccount_id: v4(),
      newAccount_name: "",
      newAccount_description: [],
      newAccount_website: "",
      newAccount_legal_address: "",
      newAccount_image: "",
      newAccount_account_types: [],
    };
  }, [person, accountProp]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  const { dirtyFields } = form.formState;

  const isFormDirty = useCallback(() => {
    const dirty = { ...dirtyFields };
    if (dirty.newAccount_description && isAccountDescriptionEmpty) {
      delete dirty.newAccount_description;
    }
    return Object.keys(dirty).length > 0 || (contactDetailsRef.current?.isDirty() ?? false);
  }, [dirtyFields, isAccountDescriptionEmpty]);

  const handleStepClick = (step: number) => {
    if (isEditMode) return;
    setCurrentStep(step);
  };

  const handleNext = () => {
    if (accountMode === "select" && !selectedAccount) {
      form.setError("account", { message: t("features.person.relationships.account.error") });
      return;
    }
    if (accountMode === "create") {
      const name = form.getValues("newAccount_name");
      if (!name || name.trim().length === 0) {
        form.setError("newAccount_name", { message: t("features.account.fields.name.error") });
        return;
      }
    }
    setCurrentStep(2);
  };

  const handleAccountSelected = (account?: AccountInterface) => {
    setSelectedAccount(account);
    if (account) {
      form.setValue("account", { id: account.id, name: account.name }, { shouldDirty: true });
    } else {
      form.setValue("account", { id: "", name: "" }, { shouldDirty: true });
    }
  };

  const renderPersonFields = () => (
    <div className="flex w-full gap-x-4">
      <div className="flex w-40 flex-col gap-y-4">
        <FileUploader
          value={personFiles}
          onValueChange={setPersonFiles}
          dropzoneOptions={dropzone}
          className="h-40 w-40 rounded-full p-0"
        >
          <FileInput className="bg-muted text-muted-foreground flex h-full w-full flex-col items-center justify-center">
            {!resetPersonImage && (personFile || person?.image) ? (
              <Image
                src={personFile ? URL.createObjectURL(personFile) : person?.image || ""}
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
        {!resetPersonImage && (personFile || person?.image) && (
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setPersonFile(null);
              setResetPersonImage(true);
              form.setValue("image", "");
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
              id="title"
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
              id="first_name"
              name={t("features.person.fields.first_name.label")}
              placeholder={t("features.person.fields.first_name.placeholder")}
              isRequired
            />
          </div>
          <div className="col-span-1 md:col-span-3">
            <FormInput
              form={form}
              id="last_name"
              name={t("features.person.fields.last_name.label")}
              placeholder={t("features.person.fields.last_name.placeholder")}
              isRequired
            />
          </div>
        </div>
        <h3 className="mt-4 text-sm font-semibold">{t("features.person.sections.role_organization")}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {isEditMode && (
            <AccountSelector
              id="account"
              form={form}
              label={t("features.person.relationships.account.label")}
              placeholder={t("features.person.relationships.account.placeholder")}
              isRequired
            />
          )}
          <FormInput
            form={form}
            id="role"
            name={t("features.person.relationships.account.fields.role.label")}
            placeholder={t("features.person.relationships.account.fields.role.placeholder")}
          />
          <FormInput
            form={form}
            id="department"
            name={t("features.person.fields.department.label")}
            placeholder={t("features.person.fields.department.placeholder")}
          />
        </div>
      </div>
    </div>
  );

  const renderAccountStep = () => (
    <div className="flex w-full flex-col gap-y-4">
      <div className="flex gap-x-2">
        <Button
          type="button"
          variant={accountMode === "select" ? "default" : "outline"}
          size="sm"
          onClick={() => setAccountMode("select")}
        >
          {t("features.person.wizard.select_existing")}
        </Button>
        <Button
          type="button"
          variant={accountMode === "create" ? "default" : "outline"}
          size="sm"
          onClick={() => setAccountMode("create")}
        >
          {t("features.person.wizard.create_new")}
        </Button>
      </div>

      {accountMode === "select" && (
        <>
          <AccountSelector
            id="account"
            form={form}
            label={t("features.person.relationships.account.label")}
            placeholder={t("features.person.relationships.account.placeholder")}
            onChange={handleAccountSelected}
            isRequired
          />
          {selectedAccount && <AccountSummaryCard account={selectedAccount} />}
        </>
      )}

      {accountMode === "create" && (
        <div className="flex w-full gap-x-4">
          <div className="flex w-40 flex-col gap-y-4">
            <FileUploader
              value={accountFiles}
              onValueChange={setAccountFiles}
              dropzoneOptions={dropzone}
              className="h-40 w-40 rounded-full p-0"
            >
              <FileInput className="bg-muted text-muted-foreground flex h-full w-full flex-col items-center justify-center">
                {!resetAccountImage && accountFile ? (
                  <Image
                    src={URL.createObjectURL(accountFile)}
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
            {!resetAccountImage && accountFile && (
              <Button
                size="sm"
                variant="outline"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setAccountFile(null);
                  setResetAccountImage(true);
                  form.setValue("newAccount_image", "");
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
                  id="newAccount_name"
                  name={t("features.account.fields.name.label")}
                  placeholder={t("features.account.fields.name.placeholder")}
                  isRequired
                />
              </div>
              <div className="flex flex-col gap-y-2">
                <span className="text-sm font-medium">{t("features.account.fields.account_types.label")}</span>
                <div className="flex gap-x-4">
                  {AccountRoleOptions.map((role) => {
                    const currentRoles: string[] = form.watch("newAccount_account_types") ?? [];
                    const isChecked = currentRoles.includes(role);
                    return (
                      <div key={role} className="flex items-center gap-x-2">
                        <Checkbox
                          id={`newAccount_account_types_${role}`}
                          checked={isChecked}
                          onCheckedChange={(checked) => {
                            const updated = checked ? [...currentRoles, role] : currentRoles.filter((r) => r !== role);
                            form.setValue("newAccount_account_types", updated, { shouldDirty: true });
                          }}
                        />
                        <Label htmlFor={`newAccount_account_types_${role}`}>
                          {t("features.account.fields.account_types.value", { value: role })}
                        </Label>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <h3 className="mt-4 text-sm font-semibold">{t("features.account.sections.contact_details")}</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormInput
                form={form}
                id="newAccount_website"
                name={t("features.account.fields.website.label")}
                placeholder={t("features.account.fields.website.placeholder")}
                type="link"
              />
              <div className="col-span-1 md:col-span-2">
                <FormPlaceAutocomplete
                  form={form}
                  id="newAccount_legal_address"
                  name={t("features.account.fields.legal_address.label")}
                  placeholder={t("features.account.fields.legal_address.placeholder")}
                />
              </div>
            </div>
            <h3 className="mt-4 text-sm font-semibold">{t("features.account.sections.additional_information")}</h3>
            <FormBlockNote
              form={form}
              id="newAccount_description"
              name={t("features.account.fields.description.label")}
              placeholder={t("features.account.fields.description.placeholder")}
              type="account"
              onEmptyChange={setIsAccountDescriptionEmpty}
            />
          </div>
        </div>
      )}
    </div>
  );

  return (
    <EditorSheet
      form={form}
      entityType={t("entities.persons", { count: 1 })}
      entityName={person?.first_name}
      isEdit={isEditMode}
      module={CrmModules.Person}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      onSubmit={async (values) => {
        let accountId = values.account?.id;

        if (!isEditMode && accountMode === "create") {
          if (!values.newAccount_name || values.newAccount_name.trim().length === 0) {
            form.setError("newAccount_name", {
              message: t("features.account.fields.name.error"),
            });
            setCurrentStep(1);
            return;
          }

          if (values.newAccount_image && accountContentType && accountFile) {
            await S3Service.upload({
              key: values.newAccount_image,
              contentType: accountContentType,
              file: accountFile,
              isPublic: true,
            });
          }

          const accountPayload: AccountInput = {
            id: values.newAccount_id,
            name: values.newAccount_name,
            description: values.newAccount_description,
            website: values.newAccount_website,
            legal_address: values.newAccount_legal_address,
            account_types: values.newAccount_account_types,
          };

          if (accountFile) {
            accountPayload.image = values.newAccount_image;
          } else if (resetAccountImage) {
            accountPayload.image = "";
          }

          try {
            const newAccount = await AccountService.create(accountPayload);
            accountId = newAccount.id;
          } catch (error) {
            errorToast({ title: t("generic.errors.create"), error });
            return;
          }
        }

        if (values.image && personContentType && personFile) {
          await S3Service.upload({
            key: values.image,
            contentType: personContentType,
            file: personFile,
            isPublic: true,
          });
        }

        // Create contact details and locations from step 3 (if any data)
        const contactDetailsData = contactDetailsRef.current?.getData();
        const createdContactDetailIds: string[] = [];
        const createdLocationIds: string[] = [];

        if (contactDetailsData) {
          for (const cd of contactDetailsData.contactDetails) {
            try {
              const cdPayload: ContactDetailInput = {
                id: cd.id,
                value: cd.value,
                contactDetailType: cd.contactDetailType ? [cd.contactDetailType] : [],
                label: cd.label,
                isPrimary: cd.isPrimary,
              };
              await ContactDetailService.create(cdPayload);
              createdContactDetailIds.push(cd.id);
            } catch (error) {
              errorToast({ title: t("generic.errors.create"), error });
              return;
            }
          }

          for (const loc of contactDetailsData.locations) {
            try {
              const locPayload: LocationInput = {
                id: loc.id,
                address: loc.address,
                is_primary: loc.is_primary,
                personId: values.id,
              };
              await LocationService.create(locPayload);
              createdLocationIds.push(loc.id);
            } catch (error) {
              errorToast({ title: t("generic.errors.create"), error });
              return;
            }
          }
        }

        const personPayload: PersonInput = {
          id: values.id,
          title: values.title,
          first_name: values.first_name,
          last_name: values.last_name,
          department: values.department,
          accountId: accountId,
          role: values.role,
          contactDetailIds: createdContactDetailIds.length > 0 ? createdContactDetailIds : undefined,
          locationIds: createdLocationIds.length > 0 ? createdLocationIds : undefined,
        };

        // On edit the image goes through its own route (patchImage) after the update: the update never
        // carries it, so an edit without a new photo keeps the stored one.
        if (!person) {
          if (personFile) {
            personPayload.image = values.image;
          } else if (resetPersonImage) {
            personPayload.image = "";
          }

          return await PersonService.create(personPayload);
        }

        const updated = await PersonService.update(personPayload);

        if (personFile && values.image) return await PersonService.patchImage({ id: values.id, image: values.image });
        if (resetPersonImage) return await PersonService.patchImage({ id: values.id, image: "" });

        return updated;
      }}
      onRevalidate={revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setCurrentStep(1);
        setAccountMode("select");
        setSelectedAccount(accountProp ?? person?.account);
        setPersonFile(null);
        setPersonFiles(null);
        setResetPersonImage(false);
        setAccountFile(null);
        setAccountFiles(null);
        setResetAccountImage(false);
        setIsAccountDescriptionEmpty(true);
        contactDetailsRef.current?.reset();
        return getDefaultValues();
      }}
      onClose={onClose}
      trigger={trigger}
      forceShow={forceShow}
      dialogOpen={dialogOpen}
      onDialogOpenChange={onDialogOpenChange}
    >
      {!isEditMode && <StepIndicator currentStep={currentStep} onStepClick={handleStepClick} t={t} />}

      {!isEditMode && currentStep === 1 && renderAccountStep()}

      {(isEditMode || currentStep === 2) && renderPersonFields()}

      {!isEditMode && currentStep === 3 && <PersonContactDetailsStep ref={contactDetailsRef} />}

      {!isEditMode && currentStep === 1 ? (
        <div className="flex justify-end gap-x-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t("ui.buttons.cancel")}
          </Button>
          <Button type="button" onClick={handleNext}>
            {t("ui.buttons.next")}
          </Button>
        </div>
      ) : !isEditMode && currentStep === 2 ? (
        <div className="flex justify-between">
          <Button type="button" variant="outline" onClick={() => setCurrentStep(1)}>
            {t("ui.buttons.back")}
          </Button>
          <Button type="button" onClick={() => setCurrentStep(3)}>
            {t("ui.buttons.next")}
          </Button>
        </div>
      ) : !isEditMode && currentStep === 3 ? (
        <div className="flex justify-start">
          <Button type="button" variant="outline" onClick={() => setCurrentStep(2)}>
            {t("ui.buttons.back")}
          </Button>
        </div>
      ) : null}
    </EditorSheet>
  );
}

export default function PersonEditor(props: PersonEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.person ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: CrmModules.Person, action, data: props.person })) return null;

  return <PersonEditorInternal {...props} />;
}
