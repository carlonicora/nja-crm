"use client";

import { CrmModules } from "../../../crm.registry";
import { LocationInput, LocationInterface } from "../../data/LocationInterface";
import { LocationService } from "../../data/LocationService";
import AccountSelector from "../../../account/components/forms/AccountSelector";
import PersonSelector from "../../../person/components/forms/PersonSelector";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { getCrmUiConfig } from "../../../config/crm.ui.config";
import { EditorSheet, FormInput, FormPlaceAutocomplete, FormTextarea } from "@carlonicora/nextjs-jsonapi/components";
import type { PlaceSuggestion } from "@carlonicora/nextjs-jsonapi/components";

import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { entityObjectSchema } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";

type LocationEditorProps = {
  location?: LocationInterface;
  propagateChanges?: (location: LocationInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function LocationEditorInternal({
  location,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: LocationEditorProps) {
  const router = useI18nRouter();
  const { revalidatePaths } = getCrmUiConfig().helpers;
  const t = useTranslations();

  const formSchema = z.object({
    id: z.uuidv4(),
    address: z.string().min(1, {
      message: t(`features.location.fields.address.error`),
    }),
    description: z.string().optional(),
    geolocation: z.string().optional(),
    is_primary: z.boolean().optional(),
    street_number: z.string().optional(),
    street: z.string().optional(),
    city: z.string().optional(),
    province: z.string().optional(),
    region: z.string().optional(),
    postcode: z.string().optional(),
    country: z.string().optional(),
    country_code: z.string().optional(),
    account: entityObjectSchema.optional(),
    person: entityObjectSchema.optional(),
  });

  const getDefaultValues = () => ({
    id: location?.id || v4(),
    address: location?.address || "",
    description: location?.description || "",
    geolocation: location?.geolocation || "",
    is_primary: location?.is_primary || false,
    street_number: location?.street_number || "",
    street: location?.street || "",
    city: location?.city || "",
    province: location?.province || "",
    region: location?.region || "",
    postcode: location?.postcode || "",
    country: location?.country || "",
    country_code: location?.country_code || "",
    account: location?.account ? { id: location.account.id, name: location.account.name } : undefined,
    person: location?.person ? { id: location.person.id, name: location.person.id } : undefined,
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
      entityType={t(`entities.locations`, { count: 1 })}
      entityName={location?.address}
      isEdit={!!location}
      module={CrmModules.Location}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="md"
      onSubmit={async (values) => {
        const payload: LocationInput = {
          id: values.id,
          address: values.address,
          description: values.description,
          geolocation: values.geolocation,
          is_primary: values.is_primary,
          street_number: values.street_number,
          street: values.street,
          city: values.city,
          province: values.province,
          region: values.region,
          postcode: values.postcode,
          country: values.country,
          country_code: values.country_code,
          accountId: values.account?.id,
          personId: values.person?.id,
        };

        return location ? await LocationService.update(payload) : await LocationService.create(payload);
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
        <FormPlaceAutocomplete
          form={form}
          id="address"
          name={t(`features.location.fields.address.label`)}
          placeholder={t(`features.location.fields.address.placeholder`)}
          isRequired
          onPlaceSelect={(place) => {
            if (place.addressComponents) {
              form.setValue("street_number", place.addressComponents.street_number);
              form.setValue("street", place.addressComponents.street);
              form.setValue("city", place.addressComponents.city);
              form.setValue("province", place.addressComponents.province);
              form.setValue("region", place.addressComponents.region);
              form.setValue("postcode", place.addressComponents.postcode);
              form.setValue("country", place.addressComponents.country);
              form.setValue("country_code", place.addressComponents.country_code);
            }
          }}
        />
        <div className="grid grid-cols-2 gap-x-4">
          <FormInput
            form={form}
            id="street_number"
            name={t(`features.location.fields.street_number.label`)}
            placeholder={t(`features.location.fields.street_number.placeholder`)}
          />
          <FormInput
            form={form}
            id="street"
            name={t(`features.location.fields.street.label`)}
            placeholder={t(`features.location.fields.street.placeholder`)}
          />
        </div>
        <div className="grid grid-cols-2 gap-x-4">
          <FormInput
            form={form}
            id="city"
            name={t(`features.location.fields.city.label`)}
            placeholder={t(`features.location.fields.city.placeholder`)}
          />
          <FormInput
            form={form}
            id="province"
            name={t(`features.location.fields.province.label`)}
            placeholder={t(`features.location.fields.province.placeholder`)}
          />
        </div>
        <div className="grid grid-cols-2 gap-x-4">
          <FormInput
            form={form}
            id="region"
            name={t(`features.location.fields.region.label`)}
            placeholder={t(`features.location.fields.region.placeholder`)}
          />
          <FormInput
            form={form}
            id="postcode"
            name={t(`features.location.fields.postcode.label`)}
            placeholder={t(`features.location.fields.postcode.placeholder`)}
          />
        </div>
        <div className="grid grid-cols-2 gap-x-4">
          <FormInput
            form={form}
            id="country"
            name={t(`features.location.fields.country.label`)}
            placeholder={t(`features.location.fields.country.placeholder`)}
          />
          <FormInput
            form={form}
            id="country_code"
            name={t(`features.location.fields.country_code.label`)}
            placeholder={t(`features.location.fields.country_code.placeholder`)}
          />
        </div>
        <FormTextarea
          className="h-20 min-h-20"
          form={form}
          id="description"
          name={t(`features.location.fields.description.label`)}
          placeholder={t(`features.location.fields.description.placeholder`)}
        />
        <FormInput
          form={form}
          id="geolocation"
          name={t(`features.location.fields.geolocation.label`)}
          placeholder={t(`features.location.fields.geolocation.placeholder`)}
        />
        <FormInput
          form={form}
          id="is_primary"
          name={t(`features.location.fields.is_primary.label`)}
          placeholder={t(`features.location.fields.is_primary.placeholder`)}
        />
        <AccountSelector
          id="account"
          form={form}
          label={t(`features.location.relationships.account.label`)}
          placeholder={t(`features.location.relationships.account.placeholder`)}
        />
        <PersonSelector
          id="person"
          form={form}
          label={t(`features.location.relationships.person.label`)}
          placeholder={t(`features.location.relationships.person.placeholder`)}
        />
      </div>
    </EditorSheet>
  );
}

export default function LocationEditor(props: LocationEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.location ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: CrmModules.Location, action: action, data: props.location })) return null;

  return <LocationEditorInternal {...props} />;
}
