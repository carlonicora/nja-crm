"use client";

import AccountFormContent, { AccountFormContentHandle } from "../../../account/components/forms/AccountFormContent";
import { AccountSummaryCard } from "../../../account/components/details/AccountSummaryCard";
import AccountSelector from "../../../account/components/forms/AccountSelector";
import { AccountInput, AccountInterface } from "../../../account/data/AccountInterface";
import { AccountService } from "../../../account/data/AccountService";
import OpportunityPersonSelector from "./OpportunityPersonSelector";
import { OpportunityInput, OpportunityInterface } from "../../data/OpportunityInterface";
import { OpportunityService } from "../../data/OpportunityService";
import PersonFormContent, { PersonFormContentHandle } from "../../../person/components/forms/PersonFormContent";
import { PersonInput, PersonInterface } from "../../../person/data/PersonInterface";
import { PersonService } from "../../../person/data/PersonService";
import PipelineStageSelector from "../../../pipeline-stage/components/forms/PipelineStageSelector";
import PipelineSelector from "../../../pipeline/components/forms/PipelineSelector";
import { PipelineInterface } from "../../../pipeline/data/PipelineInterface";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import {
  Button,
  EditorSheet,
  errorToast,
  FormBlockNote,
  FormDate,
  FormInput,
  FormSelect,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action, entityObjectSchema, S3Service } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { AccountStatusOptions } from "../../../../shared/account-status.options";
import { OpportunitySourceOptions } from "../../../../shared/opportunity-source.options";
import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";
import { CrmModules } from "../../../crm.registry";
import { getCrmUiConfig, type CrmOpportunityEditorSection } from "../../../config/crm.ui.config";

type CrmOpportunityEditorSectionState = ReturnType<CrmOpportunityEditorSection["useSection"]>;

const NO_SECTION: CrmOpportunityEditorSectionState = {
  afterSource: null,
  afterNotes: null,
  isDirty: false,
  validate: async () => true,
  save: async () => undefined,
  reset: () => undefined,
};

function useNoSection(): CrmOpportunityEditorSectionState {
  return NO_SECTION;
}

type OpportunityEditorProps = {
  opportunity?: OpportunityInterface;
  account?: AccountInterface;
  person?: PersonInterface;
  propagateChanges?: (opportunity: OpportunityInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function OpportunityEditorInternal({
  opportunity,
  account: initialAccount,
  person: initialPerson,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: OpportunityEditorProps) {
  const router = useI18nRouter();
  const { company } = useCurrentUserContext();
  const t = useTranslations();
  const { revalidatePaths, parseCurrencyInput, centsToInputValue } = getCrmUiConfig().helpers;
  const useSection = getCrmUiConfig().opportunity?.editorSection?.useSection ?? useNoSection;
  const savedOpportunity = useRef<OpportunityInterface | undefined>(undefined);

  const isEditMode = !!opportunity;
  const [showCreateAccountForm, setShowCreateAccountForm] = useState(false);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<AccountInterface | undefined>(
    opportunity?.account ?? initialAccount ?? initialPerson?.account,
  );
  const [selectedPipeline, setSelectedPipeline] = useState<PipelineInterface | undefined>(
    opportunity?.pipelineStage?.pipeline,
  );
  const isOpportunityNotesEmpty = useCallback(
    () => !opportunity?.notes || (Array.isArray(opportunity.notes) && opportunity.notes.length === 0),
    [opportunity],
  );
  const [isNotesEmpty, setIsNotesEmpty] = useState<boolean>(isOpportunityNotesEmpty);

  // Account create form (separate from opportunity form)
  const accountFormRef = useRef<AccountFormContentHandle>(null);
  const accountFormSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, { message: t("features.account.fields.name.error") }),
        description: z.any().optional(),
        website: z.string().optional(),
        legal_address: z.string().optional(),
        image: z.string().optional(),
        account_types: z.array(z.string()).optional(),
        status: z.union([z.enum(AccountStatusOptions), z.literal("")]).optional(),
      }),
    [t],
  );
  const accountForm = useForm<z.infer<typeof accountFormSchema>>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: {
      id: v4(),
      name: "",
      description: [],
      website: "",
      legal_address: "",
      image: "",
      account_types: [],
      status: "",
    },
  });

  const resetAccountForm = useCallback(() => {
    accountForm.reset({
      id: v4(),
      name: "",
      description: [],
      website: "",
      legal_address: "",
      image: "",
      account_types: [],
      status: "",
    });
    accountFormRef.current?.reset();
  }, [accountForm]);

  const handleCreateAccount = useCallback(async () => {
    const valid = await accountForm.trigger(["name"]);
    if (!valid) return;

    setIsCreatingAccount(true);
    try {
      const values = accountForm.getValues();
      const imageData = accountFormRef.current?.getImageData();

      if (values.image && imageData?.contentType && imageData?.file) {
        await S3Service.upload({
          key: values.image,
          contentType: imageData.contentType,
          file: imageData.file,
          isPublic: true,
        });
      }

      const accountPayload: AccountInput = {
        id: values.id,
        name: values.name,
        description: values.description,
        website: values.website,
        legal_address: values.legal_address,
        account_types: values.account_types,
        status: values.status,
      };

      if (imageData?.file) {
        accountPayload.image = values.image;
      }

      const newAccount = await AccountService.create(accountPayload);
      handleAccountSelected(newAccount);
      setShowCreateAccountForm(false);
      resetAccountForm();
    } catch (error) {
      errorToast({ title: t("generic.errors.create"), error });
    } finally {
      setIsCreatingAccount(false);
    }
  }, [accountForm, t, resetAccountForm]);

  // Person create form (separate from opportunity form)
  const [showCreatePersonForm, setShowCreatePersonForm] = useState(false);
  const [isCreatingPerson, setIsCreatingPerson] = useState(false);
  const personFormRef = useRef<PersonFormContentHandle>(null);
  const personFormSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        title: z.string().optional(),
        first_name: z.string().min(1, { message: t("features.person.fields.first_name.error") }),
        last_name: z.string().min(1, { message: t("features.person.fields.last_name.error") }),
        image: z.string().optional(),
        role: z.string().optional(),
        department: z.string().optional(),
      }),
    [t],
  );
  const personForm = useForm<z.infer<typeof personFormSchema>>({
    resolver: zodResolver(personFormSchema),
    defaultValues: {
      id: v4(),
      title: "",
      first_name: "",
      last_name: "",
      image: "",
      role: "",
      department: "",
    },
  });

  const resetPersonForm = useCallback(() => {
    personForm.reset({
      id: v4(),
      title: "",
      first_name: "",
      last_name: "",
      image: "",
      role: "",
      department: "",
    });
    personFormRef.current?.reset();
  }, [personForm]);

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        account: entityObjectSchema.refine((data) => data.id && data.id.length > 0, {
          message: t(`features.opportunity.relationships.account.error`),
        }),
        person: z
          .array(
            z.object({
              id: z.string(),
              display_name: z.string(),
              role: z.string().optional(),
              is_primary: z.boolean(),
            }),
          )
          .min(1, {
            message: t(`features.opportunity.relationships.person.error`),
          }),
        name: z.string().optional(),
        source: z.string().optional(),
        expected_close_date: z.date().optional(),
        pipelineStage: entityObjectSchema.refine((data) => data.id && data.id.length > 0, {
          message: t(`features.opportunity.relationships.pipelinestage.error`),
        }),
        notes: z.any().optional(),
        value: z.string().optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(() => {
    const prefilledAccount = opportunity?.account ?? initialAccount ?? initialPerson?.account;
    const prefilledPersons = opportunity?.persons
      ? opportunity.persons.map((p) => ({
          id: p.id,
          display_name: [p.title, p.first_name, p.last_name].filter(Boolean).join(" "),
          role: p.role || undefined,
          is_primary: p.is_primary ?? false,
        }))
      : initialPerson
        ? [
            {
              id: initialPerson.id,
              display_name: [initialPerson.title, initialPerson.first_name, initialPerson.last_name]
                .filter(Boolean)
                .join(" "),
              role: initialPerson.role || undefined,
              is_primary: true,
            },
          ]
        : [];

    return {
      id: opportunity?.id || v4(),
      account: prefilledAccount ? { id: prefilledAccount.id, name: prefilledAccount.name } : undefined,
      person: prefilledPersons,
      name: opportunity?.name || "",
      source: opportunity?.source || "",
      expected_close_date: opportunity?.expected_close_date,
      pipelineStage: opportunity?.pipelineStage
        ? { id: opportunity.pipelineStage.id, name: opportunity.pipelineStage.name }
        : undefined,
      _pipeline: opportunity?.pipelineStage?.pipeline
        ? { id: opportunity.pipelineStage.pipeline.id, name: opportunity.pipelineStage.pipeline.name }
        : undefined,
      notes: opportunity?.notes ?? [],
      value: opportunity?.value ? centsToInputValue(opportunity.value) : "",
    };
  }, [opportunity, initialAccount, initialPerson]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // Whether the sheet is open, for the section: the editor stays mounted while closed, and the section reads its
  // data afresh on every open.
  const [sheetOpen, setSheetOpen] = useState(false);
  const handleSheetOpenChange = useCallback(
    (open: boolean) => {
      setSheetOpen(open);
      onDialogOpenChange?.(open);
    },
    [onDialogOpenChange],
  );
  // A parent that drives the sheet (dialogOpen) is not echoed through onDialogOpenChange.
  useEffect(() => {
    if (dialogOpen !== undefined) setSheetOpen(dialogOpen);
  }, [dialogOpen]);

  const section = useSection({
    opportunity,
    form,
    account: selectedAccount,
    setValue: (cents) => form.setValue("value", cents, { shouldDirty: true }),
    open: sheetOpen,
  });

  const handleCreatePerson = useCallback(async () => {
    const valid = await personForm.trigger(["first_name", "last_name"]);
    if (!valid) return;

    const accountId = selectedAccount?.id;
    if (!accountId) return;

    setIsCreatingPerson(true);
    try {
      const values = personForm.getValues();
      const imageData = personFormRef.current?.getImageData();

      if (values.image && imageData?.contentType && imageData?.file) {
        await S3Service.upload({
          key: values.image,
          contentType: imageData.contentType,
          file: imageData.file,
          isPublic: true,
        });
      }

      const personPayload: PersonInput = {
        id: values.id,
        title: values.title || undefined,
        first_name: values.first_name,
        last_name: values.last_name,
        role: values.role || undefined,
        department: values.department || undefined,
        accountId,
      };

      if (imageData?.file) {
        personPayload.image = values.image;
      }

      const newPerson = await PersonService.create(personPayload);

      // Add the new person to the opportunity form's person list
      const current = form.getValues("person") ?? [];
      const isFirst = current.length === 0;
      const entry = {
        id: newPerson.id,
        display_name: [values.title, values.first_name, values.last_name].filter(Boolean).join(" "),
        role: values.role || undefined,
        is_primary: isFirst,
      };
      form.setValue("person", [...current, entry], { shouldDirty: true });

      setShowCreatePersonForm(false);
      resetPersonForm();
    } catch (error) {
      errorToast({ title: t("generic.errors.create"), error });
    } finally {
      setIsCreatingPerson(false);
    }
  }, [personForm, selectedAccount, form, t, resetPersonForm]);

  const isFormDirty = useCallback(() => {
    const dirty = { ...form.formState.dirtyFields };
    if (dirty.notes && isNotesEmpty) {
      delete dirty.notes;
    }
    return Object.keys(dirty).length > 0 || section.isDirty;
  }, [form.formState.dirtyFields, isNotesEmpty, section.isDirty]);

  const handleAccountSelected = (account?: AccountInterface) => {
    setSelectedAccount(account);
    if (account) {
      form.setValue("account", { id: account.id, name: account.name }, { shouldDirty: true });
    } else {
      form.setValue("account", { id: "", name: "" }, { shouldDirty: true });
    }
  };

  const handlePipelineSelected = (pipeline?: PipelineInterface) => {
    setSelectedPipeline(pipeline);
    form.setValue("pipelineStage", undefined as any, { shouldDirty: true });
  };

  return (
    <EditorSheet
      form={form}
      entityType={t(`entities.opportunities`, { count: 1 })}
      entityName={opportunity?.name}
      isEdit={isEditMode}
      module={CrmModules.Opportunity}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="xl"
      onBeforeSubmit={() => section.validate()}
      onSubmit={async (values) => {
        const accountId = values.account?.id;

        const personIds = values.person ? values.person.map((p) => p.id) : [];
        const personMeta = values.person
          ? values.person.map((p) => ({
              id: p.id,
              is_primary: p.is_primary ?? false,
            }))
          : [];

        const payload: OpportunityInput = {
          id: values.id,
          name: opportunity ? values.name : savedOpportunity.current?.name,
          source: values.source,
          expected_close_date: values.expected_close_date,
          notes: values.notes,
          // An emptied field is sent as null, so the stored value is cleared.
          value: values.value ? parseCurrencyInput(values.value) : null,
          accountId: accountId,
          personIds: personIds,
          personMeta: personMeta,
          pipelineStageId: values.pipelineStage?.id,
        };
        if (!opportunity && savedOpportunity.current) payload.id = savedOpportunity.current.id;

        const result =
          opportunity || savedOpportunity.current
            ? await OpportunityService.update(payload)
            : await OpportunityService.create(payload);
        if (!opportunity) savedOpportunity.current = result;

        await section.save(result.id);

        const saved = await OpportunityService.findOne({ id: result.id });
        // Fully saved: the next create starts from scratch.
        savedOpportunity.current = undefined;
        return saved;
      }}
      onRevalidate={revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setShowCreateAccountForm(false);
        setShowCreatePersonForm(false);
        resetAccountForm();
        resetPersonForm();
        // The sheet calls onReset when it closes and when an edit sheet (re)opens. A create
        // whose later step (the section, or the reload) failed is retried by submitting again
        // while the sheet is still open; closing discards that draft, so the next create or the
        // edit of another opportunity never reuses the record that failed half-way.
        savedOpportunity.current = undefined;
        setSelectedAccount(opportunity?.account ?? initialAccount ?? initialPerson?.account);
        setSelectedPipeline(opportunity?.pipelineStage?.pipeline);
        setIsNotesEmpty(isOpportunityNotesEmpty());
        section.reset();
        return getDefaultValues();
      }}
      onClose={onClose}
      trigger={trigger}
      forceShow={forceShow}
      dialogOpen={dialogOpen}
      onDialogOpenChange={handleSheetOpenChange}
    >
      <div className="flex w-full flex-col gap-y-6">
        {/* Account selector + inline create */}
        <div className="relative flex w-full flex-col gap-y-4">
          <div className="flex items-end gap-x-2">
            <div className="flex-1">
              <AccountSelector
                id="account"
                form={form}
                label={t("features.opportunity.relationships.account.label")}
                placeholder={t("features.opportunity.relationships.account.placeholder")}
                onChange={handleAccountSelected}
                isRequired
              />
            </div>
            {!isEditMode && (
              <Button type="button" variant="outline" size="sm" onClick={() => setShowCreateAccountForm(true)}>
                {t("features.opportunity.wizard.create_new")}
              </Button>
            )}
          </div>

          {selectedAccount && <AccountSummaryCard account={selectedAccount} />}

          {showCreateAccountForm && (
            <>
              <div className="bg-background/80 absolute inset-0 z-10" />
              <div className="relative z-20 rounded-lg border p-4">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    {t("features.opportunity.wizard.create_new")} {t("entities.accounts", { count: 1 })}
                  </h3>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowCreateAccountForm(false);
                      resetAccountForm();
                    }}
                  >
                    <XIcon className="h-4 w-4" />
                  </Button>
                </div>
                <AccountFormContent ref={accountFormRef} form={accountForm} companyId={company?.id} />
                <div className="mt-4 flex justify-end gap-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowCreateAccountForm(false);
                      resetAccountForm();
                    }}
                  >
                    {t("ui.buttons.cancel")}
                  </Button>
                  <Button type="button" onClick={handleCreateAccount} disabled={isCreatingAccount}>
                    {t("features.opportunity.wizard.create_account")}
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* Person selector + inline create */}
          <label className="mt-4 flex items-center gap-2 text-xs/relaxed leading-none font-medium">
            {t("features.opportunity.relationships.person.label")}
            <span className="text-destructive ml-1 font-semibold">*</span>
          </label>
          <OpportunityPersonSelector
            id="person"
            form={form}
            accountId={selectedAccount?.id}
            onCreateNew={() => setShowCreatePersonForm(true)}
          />

          {showCreatePersonForm && (
            <>
              <div className="bg-background/80 absolute inset-0 z-10" />
              <div className="relative z-20 rounded-lg border p-4">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    {t("features.opportunity.wizard.create_new")} {t("entities.persons", { count: 1 })}
                  </h3>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowCreatePersonForm(false);
                      resetPersonForm();
                    }}
                  >
                    <XIcon className="h-4 w-4" />
                  </Button>
                </div>
                <PersonFormContent ref={personFormRef} form={personForm} companyId={company?.id} />
                <div className="mt-4 flex justify-end gap-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowCreatePersonForm(false);
                      resetPersonForm();
                    }}
                  >
                    {t("ui.buttons.cancel")}
                  </Button>
                  <Button type="button" onClick={handleCreatePerson} disabled={isCreatingPerson}>
                    {t("features.opportunity.wizard.create_person")}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Expected close date, source */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormDate
            form={form}
            id="expected_close_date"
            name={t("features.opportunity.fields.expected_close_date.label")}
          />
          <FormSelect
            form={form}
            id="source"
            name={t("features.opportunity.fields.source.label")}
            placeholder={t("features.opportunity.fields.source.placeholder")}
            allowEmpty
            values={OpportunitySourceOptions.map((option) => ({
              id: option,
              text: option,
            }))}
          />
        </div>

        {section.afterSource}

        {/* Pipeline + stage selectors */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <PipelineSelector
            id="_pipeline"
            form={form}
            label={t("features.opportunity.relationships.pipeline.label")}
            placeholder={t("features.opportunity.relationships.pipeline.placeholder")}
            onChange={handlePipelineSelected}
            isRequired
            skipAutoSelect={isEditMode}
          />
          {selectedPipeline && (
            <PipelineStageSelector
              key={selectedPipeline.id}
              id="pipelineStage"
              form={form}
              label={t("features.opportunity.relationships.pipelinestage.label")}
              placeholder={t("features.opportunity.relationships.pipelinestage.placeholder")}
              pipelineId={selectedPipeline.id}
              isRequired
            />
          )}
        </div>

        {/* Notes */}
        <h3 className="text-sm font-semibold">{t("features.opportunity.fields.notes.label")}</h3>
        <FormBlockNote
          form={form}
          id="notes"
          name={t("features.opportunity.fields.notes.label")}
          placeholder={t("features.opportunity.fields.notes.placeholder")}
          type="opportunity"
          onEmptyChange={setIsNotesEmpty}
        />

        {section.afterNotes}

        {/* Value field */}
        <FormInput
          form={form}
          id="value"
          name={t("features.opportunity.container.value")}
          placeholder="0.00"
          type="currency"
        />
      </div>
    </EditorSheet>
  );
}

export default function OpportunityEditor(props: OpportunityEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.opportunity ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: CrmModules.Opportunity, action, data: props.opportunity })) return null;

  return <OpportunityEditorInternal {...props} />;
}
