"use client";

import { ContactDetailTypeOptions } from "../../../../shared";
import {
  FieldLabel,
  FormPlaceAutocomplete,
  Input,
  RadioGroup,
  RadioGroupItem,
} from "@carlonicora/nextjs-jsonapi/components";
import { Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";

function LocationAddressInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const miniForm = useForm({ defaultValues: { address: value } });
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const lastEmittedRef = useRef(value);

  // Sync parent → mini form (for external changes like reset)
  useEffect(() => {
    if (value !== lastEmittedRef.current) {
      miniForm.setValue("address", value);
      lastEmittedRef.current = value;
    }
  }, [value, miniForm]);

  // Watch mini form changes → propagate to parent
  useEffect(() => {
    const subscription = miniForm.watch((values) => {
      const addr = (values.address as string) ?? "";
      if (addr !== lastEmittedRef.current) {
        lastEmittedRef.current = addr;
        onChangeRef.current(addr);
      }
    });
    return () => subscription.unsubscribe();
  }, [miniForm]);

  return (
    <div className={className}>
      <FormPlaceAutocomplete form={miniForm} id="address" placeholder={placeholder} />
    </div>
  );
}

type LocationRow = {
  id: string;
  address: string;
  is_primary: boolean;
};

type ContactDetailRow = {
  id: string;
  value: string;
  contactDetailType: string;
  label: string;
  isPrimary: boolean;
};

export type PersonContactDetailsHandle = {
  getData: () => {
    locations: Array<{ id: string; address: string; is_primary: boolean }>;
    contactDetails: Array<{ id: string; value: string; contactDetailType: string; label: string; isPrimary: boolean }>;
  };
  isDirty: () => boolean;
  reset: () => void;
};

function createEmptyLocation(): LocationRow {
  return { id: v4(), address: "", is_primary: false };
}

function createEmptyContactDetail(): ContactDetailRow {
  return { id: v4(), value: "", contactDetailType: "", label: "", isPrimary: false };
}

function isLocationContentEmpty(row: LocationRow): boolean {
  return row.address === "";
}

function isContactDetailContentEmpty(row: ContactDetailRow): boolean {
  return row.value === "" && row.contactDetailType === "" && row.label === "";
}

function isLocationEmpty(row: LocationRow): boolean {
  return row.address === "" && !row.is_primary;
}

function isContactDetailEmpty(row: ContactDetailRow): boolean {
  return row.value === "" && row.contactDetailType === "" && row.label === "" && !row.isPrimary;
}

const PersonContactDetailsStep = forwardRef<PersonContactDetailsHandle>(function PersonContactDetailsStep(_props, ref) {
  const t = useTranslations();
  const [locations, setLocations] = useState<LocationRow[]>([createEmptyLocation()]);
  const [contactDetails, setContactDetails] = useState<ContactDetailRow[]>([createEmptyContactDetail()]);
  const locationsRef = useRef(locations);
  const contactDetailsRef = useRef(contactDetails);

  const updateLocations = useCallback((updater: (prev: LocationRow[]) => LocationRow[]) => {
    setLocations((prev) => {
      const next = updater(prev);
      locationsRef.current = next;
      return next;
    });
  }, []);

  const updateContactDetails = useCallback((updater: (prev: ContactDetailRow[]) => ContactDetailRow[]) => {
    setContactDetails((prev) => {
      const next = updater(prev);
      contactDetailsRef.current = next;
      return next;
    });
  }, []);

  const handleLocationChange = useCallback(
    (index: number, field: keyof LocationRow, value: string | boolean) => {
      updateLocations((prev) => {
        let next = prev.map((row, i) => (i === index ? { ...row, [field]: value } : row));
        const isLast = index === next.length - 1;

        if (isLast && !isLocationContentEmpty(next[index])) {
          // First real row gets is_primary by default
          const hasNonEmpty = next.slice(0, -1).some((r) => !isLocationContentEmpty(r));
          if (!hasNonEmpty) {
            next[index] = { ...next[index], is_primary: true };
          }
          next.push(createEmptyLocation());
        } else if (!isLast && isLocationContentEmpty(next[index])) {
          // Auto-remove emptied non-last rows
          const wasPrimary = next[index].is_primary;
          next = next.filter((_, i) => i !== index);
          if (wasPrimary) {
            const firstNonEmpty = next.findIndex((r) => !isLocationContentEmpty(r));
            if (firstNonEmpty >= 0) next[firstNonEmpty] = { ...next[firstNonEmpty], is_primary: true };
          }
        }

        return next;
      });
    },
    [updateLocations],
  );

  const handleLocationPrimaryChange = useCallback(
    (id: string) => {
      updateLocations((prev) => prev.map((row) => ({ ...row, is_primary: row.id === id })));
    },
    [updateLocations],
  );

  const handleContactDetailChange = useCallback(
    (index: number, field: keyof ContactDetailRow, value: string | boolean) => {
      updateContactDetails((prev) => {
        let next = prev.map((row, i) => (i === index ? { ...row, [field]: value } : row));
        const isLast = index === next.length - 1;

        if (isLast && !isContactDetailContentEmpty(next[index])) {
          // First real row gets isPrimary by default
          const hasNonEmpty = next.slice(0, -1).some((r) => !isContactDetailContentEmpty(r));
          if (!hasNonEmpty) {
            next[index] = { ...next[index], isPrimary: true };
          }
          next.push(createEmptyContactDetail());
        } else if (!isLast && isContactDetailContentEmpty(next[index])) {
          // Auto-remove emptied non-last rows
          const wasPrimary = next[index].isPrimary;
          next = next.filter((_, i) => i !== index);
          if (wasPrimary) {
            const firstNonEmpty = next.findIndex((r) => !isContactDetailContentEmpty(r));
            if (firstNonEmpty >= 0) next[firstNonEmpty] = { ...next[firstNonEmpty], isPrimary: true };
          }
        }

        return next;
      });
    },
    [updateContactDetails],
  );

  const handleContactDetailPrimaryChange = useCallback(
    (id: string) => {
      updateContactDetails((prev) => prev.map((row) => ({ ...row, isPrimary: row.id === id })));
    },
    [updateContactDetails],
  );

  const deleteLocation = useCallback(
    (index: number) => {
      updateLocations((prev) => {
        const next = prev.filter((_, i) => i !== index);
        if (prev[index].is_primary) {
          const firstNonEmpty = next.findIndex((r) => !isLocationContentEmpty(r));
          if (firstNonEmpty >= 0) next[firstNonEmpty] = { ...next[firstNonEmpty], is_primary: true };
        }
        return next;
      });
    },
    [updateLocations],
  );

  const deleteContactDetail = useCallback(
    (index: number) => {
      updateContactDetails((prev) => {
        const next = prev.filter((_, i) => i !== index);
        if (prev[index].isPrimary) {
          const firstNonEmpty = next.findIndex((r) => !isContactDetailContentEmpty(r));
          if (firstNonEmpty >= 0) next[firstNonEmpty] = { ...next[firstNonEmpty], isPrimary: true };
        }
        return next;
      });
    },
    [updateContactDetails],
  );

  useImperativeHandle(ref, () => ({
    getData: () => ({
      locations: locationsRef.current.filter((row) => !isLocationEmpty(row)),
      contactDetails: contactDetailsRef.current.filter((row) => !isContactDetailEmpty(row)),
    }),
    isDirty: () => {
      const hasNonEmptyLocation = locationsRef.current.some((row) => !isLocationEmpty(row));
      const hasNonEmptyContact = contactDetailsRef.current.some((row) => !isContactDetailEmpty(row));
      return hasNonEmptyLocation || hasNonEmptyContact;
    },
    reset: () => {
      const newLocations = [createEmptyLocation()];
      const newContactDetails = [createEmptyContactDetail()];
      locationsRef.current = newLocations;
      contactDetailsRef.current = newContactDetails;
      setLocations(newLocations);
      setContactDetails(newContactDetails);
    },
  }));

  const primaryLocationId = locations.find((r) => r.is_primary)?.id ?? "";
  const primaryContactDetailId = contactDetails.find((r) => r.isPrimary)?.id ?? "";

  return (
    <div className="flex flex-col gap-6">
      {/* Locations Section */}
      <div className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-semibold">{t("features.person.sections.locations")}</FieldLabel>
        {/* Header */}
        <div className="grid grid-cols-[1fr_4rem_1.75rem] items-center gap-2 px-0.5">
          <span className="text-muted-foreground text-xs">{t("features.location.fields.address.label")}</span>
          <span className="text-muted-foreground text-xs text-center">
            {t("features.location.fields.is_primary.label")}
          </span>
          <span />
        </div>
        <RadioGroup
          value={primaryLocationId}
          onValueChange={handleLocationPrimaryChange}
          className="flex flex-col gap-2"
        >
          {locations.map((location, index) => {
            const isLast = index === locations.length - 1;
            return (
              <div key={location.id} className="grid grid-cols-[1fr_4rem_1.75rem] items-center gap-2">
                <LocationAddressInput
                  value={location.address}
                  onChange={(val) => handleLocationChange(index, "address", val)}
                  placeholder={t("features.location.fields.address.placeholder")}
                />
                {!isLast ? (
                  <div className="flex justify-center">
                    <RadioGroupItem value={location.id} />
                  </div>
                ) : (
                  <span />
                )}
                {!isLast ? (
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-destructive shrink-0 p-1"
                    onClick={() => deleteLocation(index)}
                  >
                    <Trash2Icon className="size-4" />
                  </button>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
        </RadioGroup>
      </div>

      {/* Contact Details Section */}
      <div className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-semibold">{t("features.person.sections.contact_details")}</FieldLabel>
        {/* Header */}
        <div className="grid grid-cols-[9rem_1fr_8rem_4rem_1.75rem] items-center gap-2 px-0.5">
          <span className="text-muted-foreground text-xs">
            {t("features.contactdetail.fields.contactDetailType.label")}
          </span>
          <span className="text-muted-foreground text-xs">{t("features.contactdetail.fields.value.label")}</span>
          <span className="text-muted-foreground text-xs">{t("features.contactdetail.fields.label.label")}</span>
          <span className="text-muted-foreground text-xs text-center">
            {t("features.contactdetail.fields.isPrimary.label")}
          </span>
          <span />
        </div>
        <RadioGroup
          value={primaryContactDetailId}
          onValueChange={handleContactDetailPrimaryChange}
          className="flex flex-col gap-2"
        >
          {contactDetails.map((detail, index) => {
            const isLast = index === contactDetails.length - 1;
            return (
              <div key={detail.id} className="grid grid-cols-[9rem_1fr_8rem_4rem_1.75rem] items-center gap-2">
                <select
                  className="bg-input/20 dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/30 h-7 rounded-md border px-2 py-0.5 text-sm transition-colors md:text-xs/relaxed outline-none shrink-0"
                  value={detail.contactDetailType}
                  onChange={(e) => handleContactDetailChange(index, "contactDetailType", e.target.value)}
                  aria-label={t("features.contactdetail.fields.contactDetailType.placeholder")}
                >
                  <option value="">{t("features.contactdetail.fields.contactDetailType.placeholder")}</option>
                  {ContactDetailTypeOptions.map((type) => (
                    <option key={type} value={type}>
                      {t("features.contactdetail.fields.contactDetailType.value", { value: type })}
                    </option>
                  ))}
                </select>
                <Input
                  value={detail.value}
                  onChange={(e) => handleContactDetailChange(index, "value", e.target.value)}
                  placeholder={t("features.contactdetail.fields.value.placeholder")}
                  aria-label={t("features.contactdetail.fields.value.label")}
                />
                <Input
                  value={detail.label}
                  onChange={(e) => handleContactDetailChange(index, "label", e.target.value)}
                  placeholder={t("features.contactdetail.fields.label.placeholder")}
                  aria-label={t("features.contactdetail.fields.label.label")}
                />
                {!isLast ? (
                  <div className="flex justify-center">
                    <RadioGroupItem value={detail.id} />
                  </div>
                ) : (
                  <span />
                )}
                {!isLast ? (
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-destructive shrink-0 p-1"
                    onClick={() => deleteContactDetail(index)}
                  >
                    <Trash2Icon className="size-4" />
                  </button>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
        </RadioGroup>
      </div>
    </div>
  );
});

export default PersonContactDetailsStep;
