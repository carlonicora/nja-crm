"use client";

import { AccountService } from "../../../account/data/AccountService";
import { ContactDetailInput, ContactDetailInterface } from "../../data/ContactDetailInterface";
import { ContactDetailService } from "../../data/ContactDetailService";
import { PersonService } from "../../../person/data/PersonService";
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  errorToast,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { CrmModules } from "../../../crm.registry";
import { ContactDetailTypeOptions } from "../../../../shared";
import { Loader2Icon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useRef, useState } from "react";
import { v4 } from "uuid";

type ContactDetailRow = {
  id: string;
  value: string;
  contactDetailType: string;
  label: string;
  isPrimary: boolean;
};

type ContactDetailAdderProps = {
  personId?: string;
  accountId?: string;
  editItem?: ContactDetailInterface;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSaved: () => void;
};

function createEmptyRow(): ContactDetailRow {
  return { id: v4(), value: "", contactDetailType: "", label: "", isPrimary: false };
}

function isRowContentEmpty(row: ContactDetailRow): boolean {
  return row.value === "" && row.contactDetailType === "" && row.label === "";
}

function isRowEmpty(row: ContactDetailRow): boolean {
  return row.value === "" && row.contactDetailType === "" && row.label === "" && !row.isPrimary;
}

function ContactDetailAdderInternal({
  personId,
  accountId,
  editItem,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  onSaved,
}: ContactDetailAdderProps) {
  const t = useTranslations();
  const isEditMode = !!editItem;
  const [internalOpen, setInternalOpen] = useState(false);
  const [rows, setRows] = useState<ContactDetailRow[]>(() => {
    if (editItem) {
      return [
        {
          id: editItem.id,
          value: editItem.value,
          contactDetailType: Array.isArray(editItem.contactDetailType)
            ? (editItem.contactDetailType[0] ?? "")
            : (editItem.contactDetailType ?? ""),
          label: editItem.label ?? "",
          isPrimary: editItem.isPrimary ?? false,
        },
      ];
    }
    return [createEmptyRow()];
  });
  const [saving, setSaving] = useState(false);
  const rowsRef = useRef(rows);
  const valueInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const onOpenChange = (next: boolean) => {
    if (isControlled && controlledOnOpenChange) {
      controlledOnOpenChange(next);
    } else {
      setInternalOpen(next);
    }
  };

  const updateRows = useCallback((updater: (prev: ContactDetailRow[]) => ContactDetailRow[]) => {
    setRows((prev) => {
      const next = updater(prev);
      rowsRef.current = next;
      return next;
    });
  }, []);

  const handleChange = useCallback(
    (index: number, field: keyof ContactDetailRow, value: string | boolean) => {
      updateRows((prev) => {
        let next = prev.map((row, i) => (i === index ? { ...row, [field]: value } : row));

        if (!isEditMode) {
          const isLast = index === next.length - 1;

          if (isLast && !isRowContentEmpty(next[index])) {
            next.push(createEmptyRow());
          } else if (!isLast && isRowContentEmpty(next[index])) {
            const wasPrimary = next[index].isPrimary;
            const removedType = next[index].contactDetailType;
            next = next.filter((_, i) => i !== index);
            if (wasPrimary && removedType) {
              const firstSameType = next.findIndex((r) => !isRowContentEmpty(r) && r.contactDetailType === removedType);
              if (firstSameType >= 0) next[firstSameType] = { ...next[firstSameType], isPrimary: true };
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
      updateRows((prev) => {
        const targetRow = prev.find((r) => r.id === id);
        if (!targetRow || !targetRow.contactDetailType) return prev;
        const targetType = targetRow.contactDetailType;
        return prev.map((row) => ({
          ...row,
          isPrimary: row.id === id ? !row.isPrimary : row.contactDetailType === targetType ? false : row.isPrimary,
        }));
      });
    },
    [updateRows],
  );

  const deleteRow = useCallback(
    (index: number) => {
      const rowId = rowsRef.current[index]?.id;
      updateRows((prev) => {
        const next = prev.filter((_, i) => i !== index);
        if (prev[index].isPrimary && prev[index].contactDetailType) {
          const sameType = prev[index].contactDetailType;
          const firstSameType = next.findIndex((r) => !isRowContentEmpty(r) && r.contactDetailType === sameType);
          if (firstSameType >= 0) next[firstSameType] = { ...next[firstSameType], isPrimary: true };
        }
        return next;
      });
      if (rowId) delete valueInputRefs.current[rowId];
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
        const payload: ContactDetailInput = {
          id: row.id,
          value: row.value,
          contactDetailType: row.contactDetailType ? [row.contactDetailType] : [],
          label: row.label,
          isPrimary: row.isPrimary,
        };
        await ContactDetailService.update(payload);
      } else {
        for (const row of nonEmptyRows) {
          const payload: ContactDetailInput = {
            id: row.id,
            value: row.value,
            contactDetailType: row.contactDetailType ? [row.contactDetailType] : [],
            label: row.label,
            isPrimary: row.isPrimary,
          };
          await ContactDetailService.create(payload);
          if (personId) {
            await PersonService.addContactDetail({ personId, contactDetailId: row.id });
          } else if (accountId) {
            await AccountService.addContactDetail({ accountId, contactDetailId: row.id });
          }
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
            value: editItem.value,
            contactDetailType: Array.isArray(editItem.contactDetailType)
              ? (editItem.contactDetailType[0] ?? "")
              : (editItem.contactDetailType ?? ""),
            label: editItem.label ?? "",
            isPrimary: editItem.isPrimary ?? false,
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
        <Button size="sm" variant="outline" data-testid="contact-detail-add" onClick={() => onOpenChange(true)}>
          {t("ui.buttons.create")}
        </Button>
      )}
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="flex max-h-[70vh] max-w-4xl flex-col overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("features.person.sections.contact_details")}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <div
              className={`grid ${isEditMode ? "grid-cols-[9rem_1fr_8rem_4rem]" : "grid-cols-[9rem_1fr_8rem_4rem_1.75rem]"} items-center gap-2 px-0.5`}
            >
              <span className="text-muted-foreground text-xs">
                {t("features.contactdetail.fields.contactDetailType.label")}
              </span>
              <span className="text-muted-foreground text-xs">{t("features.contactdetail.fields.value.label")}</span>
              <span className="text-muted-foreground text-xs">{t("features.contactdetail.fields.label.label")}</span>
              <span className="text-muted-foreground text-xs text-center">
                {t("features.contactdetail.fields.isPrimary.label")}
              </span>
              {!isEditMode && <span />}
            </div>
            <div className="flex flex-col gap-2">
              {rows.map((detail, index) => {
                const isLast = index === rows.length - 1;
                return (
                  <div
                    key={detail.id}
                    className={`grid ${isEditMode ? "grid-cols-[9rem_1fr_8rem_4rem]" : "grid-cols-[9rem_1fr_8rem_4rem_1.75rem]"} items-center gap-2`}
                  >
                    <select
                      className="bg-input/20 dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/30 h-7 rounded-md border px-2 py-0.5 text-sm transition-colors md:text-xs/relaxed outline-none shrink-0"
                      value={detail.contactDetailType}
                      onChange={(e) => {
                        handleChange(index, "contactDetailType", e.target.value);
                        if (e.target.value) {
                          requestAnimationFrame(() => {
                            valueInputRefs.current[detail.id]?.focus();
                          });
                        }
                      }}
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
                      ref={(el) => {
                        valueInputRefs.current[detail.id] = el;
                      }}
                      value={detail.value}
                      onChange={(e) => handleChange(index, "value", e.target.value)}
                      placeholder={t("features.contactdetail.fields.value.placeholder")}
                      aria-label={t("features.contactdetail.fields.value.label")}
                    />
                    <Input
                      value={detail.label}
                      onChange={(e) => handleChange(index, "label", e.target.value)}
                      placeholder={t("features.contactdetail.fields.label.placeholder")}
                      aria-label={t("features.contactdetail.fields.label.label")}
                    />
                    {isEditMode || !isLast ? (
                      <div className="flex justify-center">
                        <button
                          type="button"
                          className={`h-4 w-4 rounded-full border-2 transition-colors ${detail.isPrimary ? "border-primary bg-primary" : "border-muted-foreground hover:border-primary"}`}
                          onClick={() => handlePrimaryToggle(detail.id)}
                          aria-label={t("features.contactdetail.fields.isPrimary.label")}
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

export default function ContactDetailAdder(props: ContactDetailAdderProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const allowed = props.editItem
    ? hasPermissionToModule({ module: CrmModules.ContactDetail, action: Action.Update, data: props.editItem })
    : hasPermissionToModule({ module: CrmModules.ContactDetail, action: Action.Create }) &&
      // the link is POST /persons|accounts/:id/contact-details/:id, gated on the owner's module (create)
      (props.personId
        ? hasPermissionToModule({ module: CrmModules.Person, action: Action.Create })
        : props.accountId
          ? hasPermissionToModule({ module: CrmModules.Account, action: Action.Create })
          : true);
  if (!allowed) return null;
  return <ContactDetailAdderInternal {...props} />;
}
