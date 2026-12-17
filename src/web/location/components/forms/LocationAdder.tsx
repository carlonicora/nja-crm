"use client";

import { LocationInput, LocationInterface } from "../../data/LocationInterface";
import { LocationService } from "../../data/LocationService";
import { CrmModules } from "../../../crm.registry";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  FormPlaceAutocomplete,
  errorToast,
  type PlaceSuggestion,
} from "@carlonicora/nextjs-jsonapi/components";
import { Loader2Icon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";

type LocationRow = {
  id: string;
  address: string;
  is_primary: boolean;
  street_number?: string;
  street?: string;
  city?: string;
  province?: string;
  region?: string;
  postcode?: string;
  country?: string;
  country_code?: string;
};

type LocationAdderProps = {
  personId?: string;
  accountId?: string;
  editItem?: LocationInterface;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSaved: () => void;
};

function createEmptyRow(): LocationRow {
  return { id: v4(), address: "", is_primary: false };
}

function isRowContentEmpty(row: LocationRow): boolean {
  return row.address === "";
}

function isRowEmpty(row: LocationRow): boolean {
  return row.address === "" && !row.is_primary;
}

function LocationAddressInput({
  value,
  onChange,
  onPlaceSelect,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  onPlaceSelect?: (place: PlaceSuggestion) => void;
  placeholder?: string;
}) {
  const miniForm = useForm({ defaultValues: { address: value } });
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const lastEmittedRef = useRef(value);

  useEffect(() => {
    if (value !== lastEmittedRef.current) {
      miniForm.setValue("address", value);
      lastEmittedRef.current = value;
    }
  }, [value, miniForm]);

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

  return <FormPlaceAutocomplete form={miniForm} id="address" placeholder={placeholder} onPlaceSelect={onPlaceSelect} />;
}

function LocationAdderInternal({
  personId,
  accountId,
  editItem,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  onSaved,
}: LocationAdderProps) {
  const t = useTranslations();
  const isEditMode = !!editItem;
  const [internalOpen, setInternalOpen] = useState(false);
  const [rows, setRows] = useState<LocationRow[]>(() => {
    if (editItem) {
      return [
        {
          id: editItem.id,
          address: editItem.address,
          is_primary: editItem.is_primary ?? false,
          street_number: editItem.street_number,
          street: editItem.street,
          city: editItem.city,
          province: editItem.province,
          region: editItem.region,
          postcode: editItem.postcode,
          country: editItem.country,
          country_code: editItem.country_code,
        },
      ];
    }
    return [createEmptyRow()];
  });
  const [saving, setSaving] = useState(false);
  const rowsRef = useRef(rows);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const onOpenChange = (next: boolean) => {
    if (isControlled && controlledOnOpenChange) {
      controlledOnOpenChange(next);
    } else {
      setInternalOpen(next);
    }
  };

  const updateRows = useCallback((updater: (prev: LocationRow[]) => LocationRow[]) => {
    setRows((prev) => {
      const next = updater(prev);
      rowsRef.current = next;
      return next;
    });
  }, []);

  const handleChange = useCallback(
    (index: number, field: keyof LocationRow, value: string | boolean) => {
      updateRows((prev) => {
        let next = prev.map((row, i) => (i === index ? { ...row, [field]: value } : row));

        if (!isEditMode) {
          const isLast = index === next.length - 1;

          if (isLast && !isRowContentEmpty(next[index])) {
            next.push(createEmptyRow());
          } else if (!isLast && isRowContentEmpty(next[index])) {
            const wasPrimary = next[index].is_primary;
            next = next.filter((_, i) => i !== index);
            if (wasPrimary) {
              const firstNonEmpty = next.findIndex((r) => !isRowContentEmpty(r));
              if (firstNonEmpty >= 0) next[firstNonEmpty] = { ...next[firstNonEmpty], is_primary: true };
            }
          }
        }

        return next;
      });
    },
    [updateRows],
  );

  const handlePrimaryToggle = useCallback(
    (id: string) => {
      updateRows((prev) =>
        prev.map((row) => ({
          ...row,
          is_primary: row.id === id ? !row.is_primary : false,
        })),
      );
    },
    [updateRows],
  );

  const deleteRow = useCallback(
    (index: number) => {
      updateRows((prev) => {
        const next = prev.filter((_, i) => i !== index);
        if (prev[index].is_primary) {
          const firstNonEmpty = next.findIndex((r) => !isRowContentEmpty(r));
          if (firstNonEmpty >= 0) next[firstNonEmpty] = { ...next[firstNonEmpty], is_primary: true };
        }
        return next;
      });
    },
    [updateRows],
  );

  const handlePlaceSelect = useCallback(
    (index: number, place: PlaceSuggestion) => {
      if (place.addressComponents) {
        updateRows((prev) =>
          prev.map((row, i) =>
            i === index
              ? {
                  ...row,
                  street_number: place.addressComponents!.street_number,
                  street: place.addressComponents!.street,
                  city: place.addressComponents!.city,
                  province: place.addressComponents!.province,
                  region: place.addressComponents!.region,
                  postcode: place.addressComponents!.postcode,
                  country: place.addressComponents!.country,
                  country_code: place.addressComponents!.country_code,
                }
              : row,
          ),
        );
      }
    },
    [updateRows],
  );

  const handleSave = async () => {
    const nonEmptyRows = rowsRef.current.filter((row) => !isRowEmpty(row));
    if (nonEmptyRows.length === 0) {
      onOpenChange(false);
      return;
    }

    setSaving(true);

    try {
      if (isEditMode) {
        const row = nonEmptyRows[0];
        const payload: LocationInput = {
          id: row.id,
          address: row.address,
          is_primary: row.is_primary,
          street_number: row.street_number,
          street: row.street,
          city: row.city,
          province: row.province,
          region: row.region,
          postcode: row.postcode,
          country: row.country,
          country_code: row.country_code,
        };
        // PATCH, not PUT: the inline edit carries no account or person, and a PUT would detach both.
        await LocationService.patch(payload);
      } else {
        for (const row of nonEmptyRows) {
          const payload: LocationInput = {
            id: row.id,
            address: row.address,
            is_primary: row.is_primary,
            street_number: row.street_number,
            street: row.street,
            city: row.city,
            province: row.province,
            region: row.region,
            postcode: row.postcode,
            country: row.country,
            country_code: row.country_code,
            ...(personId ? { personId } : {}),
            ...(accountId ? { accountId } : {}),
          };
          await LocationService.create(payload);
        }
      }

      setRows([createEmptyRow()]);
      onOpenChange(false);
      onSaved();
    } catch (error) {
      errorToast({ title: t(isEditMode ? "generic.errors.update" : "generic.errors.create"), error });
    } finally {
      setSaving(false);
    }
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      if (editItem) {
        setRows([
          {
            id: editItem.id,
            address: editItem.address,
            is_primary: editItem.is_primary ?? false,
            street_number: editItem.street_number,
            street: editItem.street,
            city: editItem.city,
            province: editItem.province,
            region: editItem.region,
            postcode: editItem.postcode,
            country: editItem.country,
            country_code: editItem.country_code,
          },
        ]);
      } else {
        setRows([createEmptyRow()]);
      }
    }
    onOpenChange(nextOpen);
  };

  return (
    <>
      {!isControlled && (
        <Button size="sm" variant="outline" data-testid="location-add" onClick={() => onOpenChange(true)}>
          {t("ui.buttons.create")}
        </Button>
      )}
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="flex max-h-[70vh] max-w-3xl flex-col overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t(`entities.locations`, { count: 2 })}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <div
              className={`grid ${isEditMode ? "grid-cols-[1fr_4rem]" : "grid-cols-[1fr_4rem_1.75rem]"} items-center gap-2 px-0.5`}
            >
              <span className="text-muted-foreground text-xs">{t("features.location.fields.address.label")}</span>
              <span className="text-muted-foreground text-xs text-center">
                {t("features.location.fields.is_primary.label")}
              </span>
              {!isEditMode && <span />}
            </div>
            <div className="flex flex-col gap-2">
              {rows.map((location, index) => {
                const isLast = index === rows.length - 1;
                return (
                  <div
                    key={location.id}
                    className={`grid ${isEditMode ? "grid-cols-[1fr_4rem]" : "grid-cols-[1fr_4rem_1.75rem]"} items-center gap-2`}
                  >
                    <LocationAddressInput
                      value={location.address}
                      onChange={(val) => handleChange(index, "address", val)}
                      onPlaceSelect={(place) => handlePlaceSelect(index, place)}
                      placeholder={t("features.location.fields.address.placeholder")}
                    />
                    {isEditMode || !isLast ? (
                      <div className="flex justify-center">
                        <button
                          type="button"
                          className={`h-4 w-4 rounded-full border-2 transition-colors ${location.is_primary ? "border-primary bg-primary" : "border-muted-foreground hover:border-primary"}`}
                          onClick={() => handlePrimaryToggle(location.id)}
                          aria-label={t("features.location.fields.is_primary.label")}
                        />
                      </div>
                    ) : (
                      <span />
                    )}
                    {!isEditMode &&
                      (!isLast ? (
                        <button
                          type="button"
                          className="text-muted-foreground hover:text-destructive shrink-0 p-1"
                          onClick={() => deleteRow(index)}
                        >
                          <Trash2Icon className="size-4" />
                        </button>
                      ) : (
                        <span />
                      ))}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-x-2 pt-4">
            <Button type="button" variant="outline" onClick={() => handleClose(false)} disabled={saving}>
              {t("ui.buttons.cancel")}
            </Button>
            <Button type="button" onClick={handleSave} disabled={saving}>
              {saving && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
              {t("ui.buttons.save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function LocationAdder(props: LocationAdderProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  // A new location carries its owner in the create body, so no owner check.
  const allowed = hasPermissionToModule({
    module: CrmModules.Location,
    action: props.editItem ? Action.Update : Action.Create,
    data: props.editItem,
  });
  if (!allowed) return null;
  return <LocationAdderInternal {...props} />;
}
