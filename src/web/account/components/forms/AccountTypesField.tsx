"use client";

import { Checkbox, Label } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { AccountRoleOptions } from "../../../../shared";

type AccountTypesFieldProps = {
  form: any;
  id: string;
};

/**
 * The account-types field: one checkbox per account role, writing the array of checked roles
 * and marking the field dirty.
 */
export default function AccountTypesField({ form, id }: AccountTypesFieldProps) {
  const t = useTranslations();

  return (
    <div className="flex flex-col gap-y-2">
      <span className="text-sm font-medium">{t("features.account.fields.account_types.label")}</span>
      <div className="flex gap-x-4">
        {AccountRoleOptions.map((role) => {
          const currentRoles: string[] = form.watch(id) ?? [];
          const isChecked = currentRoles.includes(role);
          const optionId = `${id}_${role}`;
          return (
            <div key={role} className="flex items-center gap-x-2">
              <Checkbox
                id={optionId}
                checked={isChecked}
                onCheckedChange={(checked) => {
                  const updated = checked ? [...currentRoles, role] : currentRoles.filter((r) => r !== role);
                  form.setValue(id, updated, { shouldDirty: true });
                }}
              />
              <Label htmlFor={optionId}>{t("features.account.fields.account_types.value", { value: role })}</Label>
            </div>
          );
        })}
      </div>
    </div>
  );
}
