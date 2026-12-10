"use client";

import { CrmModules } from "../../../crm.registry";
import { AccountInput, AccountInterface } from "../../data/AccountInterface";
import { AccountService } from "../../data/AccountService";
import { getCrmConfig } from "../../../config/crm.config";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { relatedFormDefaults, relatedFormSchema, relatedFormToInput } from "../../../common/related.form";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { EditorSheet } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action, S3Service } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { AccountStatusOptions } from "../../../../shared";
import { z } from "zod";
import AccountFormContent, { AccountFormContentHandle } from "./AccountFormContent";

type AccountEditorProps = {
  account?: AccountInterface;
  defaultAccountTypes?: string[];
  propagateChanges?: (account: AccountInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function AccountEditorInternal({
  account,
  defaultAccountTypes,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: AccountEditorProps) {
  const router = useI18nRouter();
  const { revalidatePaths } = getCrmUiConfig().helpers;
  const { company } = useCurrentUserContext();
  const isAccountDescriptionEmpty = useCallback(
    () => !account?.description || (Array.isArray(account.description) && account.description.length === 0),
    [account],
  );
  const [isDescriptionEmpty, setIsDescriptionEmpty] = useState<boolean>(isAccountDescriptionEmpty);
  const t = useTranslations();

  const accountFormRef = useRef<AccountFormContentHandle>(null);

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, {
          message: t(`features.account.fields.name.error`),
        }),
        description: z.any().optional(),
        website: z.string().optional(),
        legal_address: z.string().optional(),
        image: z.string().optional(),
        account_types: z.array(z.string()).optional(),
        status: z.union([z.enum(AccountStatusOptions), z.literal("")]).optional(),
        base_currency: z.string().optional(),
        default_payment_terms: z.number().nullable().optional(),
        related: relatedFormSchema,
      }),
    [t],
  );

  const getDefaultValues = useCallback(() => {
    return {
      id: account?.id || v4(),
      name: account?.name || "",
      description: account?.description || [],
      website: account?.website || "",
      legal_address: account?.legal_address || "",
      image: account?.image || "",
      account_types: account?.account_types || defaultAccountTypes || [],
      status: account?.status ?? ("" as const),
      base_currency: account?.base_currency || "EUR",
      default_payment_terms: account?.default_payment_terms || null,
      related: relatedFormDefaults("account", account),
    };
  }, [account, defaultAccountTypes]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // Dirty check
  const { dirtyFields } = form.formState;

  const isFormDirty = useCallback(() => {
    const dirty = { ...dirtyFields };
    if (dirty.description && isDescriptionEmpty) {
      delete dirty.description;
    }
    return Object.keys(dirty).length > 0 || (accountFormRef.current?.isDirty() ?? false);
  }, [dirtyFields, isDescriptionEmpty]);

  return (
    <EditorSheet
      form={form}
      entityType={t(`entities.accounts`, { count: 1 })}
      entityName={account?.name}
      isEdit={!!account}
      module={CrmModules.Account}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      onSubmit={async (values) => {
        if (!accountFormRef.current) throw new Error("Validation failed");

        const { file, contentType, wasReset } = accountFormRef.current.getImageData();

        // Upload file to S3 if present
        if (values.image && contentType && file) {
          await S3Service.upload({ key: values.image, contentType, file, isPublic: true });
        }

        // Step 1: Clear removed relationships via DELETE, last configured first
        const toOneLinks = (getCrmConfig().relationships?.account ?? []).filter(
          (relationship) => relationship.cardinality === "one" && !relationship.readOnly,
        );
        for (const relationship of [...toOneLinks].reverse()) {
          const previous = account?.related(relationship.key);
          const current = (values.related as Record<string, { id?: string } | null | undefined> | undefined)?.[
            relationship.key
          ];
          if (previous && !current?.id) {
            await AccountService.removeRelated({ id: values.id, key: relationship.key, relatedId: previous.id });
          }
        }

        const payload: AccountInput = {
          id: values.id,
          name: values.name,
          description: values.description,
          website: values.website,
          legal_address: values.legal_address,
          account_types: values.account_types,
          status: values.status,
          base_currency: values.base_currency,
          default_payment_terms: values.default_payment_terms ?? undefined,
          related: relatedFormToInput("account", values.related as Record<string, unknown> | undefined),
          ...accountFormRef.current.getAddressComponents(),
        };

        if (file) {
          payload.image = values.image;
        } else if (wasReset) {
          payload.image = "";
        }

        const result = account ? await AccountService.patch(payload) : await AccountService.create(payload);
        return result;
      }}
      onRevalidate={revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setIsDescriptionEmpty(isAccountDescriptionEmpty());
        accountFormRef.current?.reset(account?.image);
        return getDefaultValues();
      }}
      onClose={onClose}
      trigger={trigger}
      forceShow={forceShow}
      dialogOpen={dialogOpen}
      onDialogOpenChange={onDialogOpenChange}
    >
      <AccountFormContent
        ref={accountFormRef}
        form={form}
        existingImage={account?.image}
        onDescriptionEmptyChange={setIsDescriptionEmpty}
        companyId={company?.id}
        account={account}
      />
    </EditorSheet>
  );
}

export default function AccountEditor(props: AccountEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.account ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: CrmModules.Account, action: action, data: props.account })) return null;

  return <AccountEditorInternal {...props} />;
}
