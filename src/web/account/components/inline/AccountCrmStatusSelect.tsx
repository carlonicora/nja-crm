"use client";

import { AccountService } from "../../data/AccountService";
import {
  errorToast,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { CrmModules } from "../../../crm.registry";
import { AccountStatusOptions, isAccountStatus, type AccountStatus } from "../../../../shared";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

const EMPTY_VALUE = "__empty__";

type AccountCrmStatusSelectProps = {
  accountId: string;
  status: AccountStatus | undefined;
  onStatusChanged?: (newStatus: AccountStatus | "") => void;
};

const STATUS_COLORS: Record<AccountStatus, string> = {
  lead: "bg-blue-500",
  qualified_lead: "bg-blue-500",
  prospect: "bg-yellow-500",
  opportunity: "bg-yellow-500",
  negotiation: "bg-yellow-500",
  pending_contract: "bg-yellow-500",
  onboarding: "bg-cyan-500",
  client: "bg-green-500",
  at_risk: "bg-orange-500",
  in_churn: "bg-orange-500",
  inactive: "bg-gray-400",
  lost: "bg-red-500",
  churned: "bg-red-500",
  disqualified: "bg-red-500",
  blacklisted: "bg-red-500",
};

function StatusLabel({ status, label }: { status: AccountStatus; label: string }) {
  return (
    <span className="flex items-center gap-x-1.5">
      <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${STATUS_COLORS[status]}`} />
      {label}
    </span>
  );
}

export function AccountCrmStatusSelect({ accountId, status, onStatusChanged }: AccountCrmStatusSelectProps) {
  const t = useTranslations();
  const [currentStatus, setCurrentStatus] = useState<AccountStatus | "">(status ?? "");
  const [isLoading, setIsLoading] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const leaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canUpdate = useCurrentUserContext().hasPermissionToModule({
    module: CrmModules.Account,
    action: Action.Update,
  });

  useEffect(() => {
    setCurrentStatus(status ?? "");
  }, [status]);

  const handleMouseEnter = useCallback(() => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    leaveTimeoutRef.current = setTimeout(() => {
      if (!isOpen) {
        setIsHovered(false);
      }
    }, 150);
  }, [isOpen]);

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setIsHovered(false);
    }
  }, []);

  const handleChange = useCallback(
    async (value: string) => {
      if (value !== EMPTY_VALUE && !isAccountStatus(value)) return;
      const actual: AccountStatus | "" = value === EMPTY_VALUE ? "" : value;
      if (actual === currentStatus) return;

      const previousStatus = currentStatus;
      setCurrentStatus(actual);
      setIsLoading(true);

      try {
        await AccountService.patch({ id: accountId, status: actual });
        onStatusChanged?.(actual);
      } catch (error) {
        setCurrentStatus(previousStatus);
        errorToast({
          title: t("generic.errors.update"),
          error,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [accountId, currentStatus, onStatusChanged, t],
  );

  const statusLabel = currentStatus ? t("features.account.fields.status.value", { value: currentStatus }) : "—";

  if (!canUpdate)
    return (
      <div
        data-testid="account-crm-status"
        data-status={currentStatus}
        data-readonly="true"
        className="flex h-7 w-40 items-center px-2 py-1.5 text-xs"
      >
        {currentStatus && <StatusLabel status={currentStatus} label={statusLabel} />}
      </div>
    );

  return (
    <div
      data-testid="account-crm-status"
      data-status={currentStatus}
      data-readonly="false"
      className="h-7 w-40"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {!isHovered && !isOpen ? (
        <div className="flex h-7 w-40 cursor-pointer items-center rounded-md border border-transparent px-2 py-1.5 text-xs/relaxed">
          {currentStatus && <StatusLabel status={currentStatus} label={statusLabel} />}
        </div>
      ) : (
        <Select
          value={currentStatus || EMPTY_VALUE}
          onValueChange={handleChange}
          disabled={isLoading}
          open={isOpen}
          onOpenChange={handleOpenChange}
        >
          <SelectTrigger className="w-40">
            <SelectValue>
              {currentStatus ? (
                <StatusLabel status={currentStatus} label={statusLabel} />
              ) : (
                <span className="text-muted-foreground">{t("features.account.fields.status.placeholder")}</span>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={EMPTY_VALUE} className="text-muted-foreground">
              —
            </SelectItem>
            {AccountStatusOptions.map((s) => (
              <SelectItem key={s} value={s}>
                <StatusLabel status={s} label={t("features.account.fields.status.value", { value: s })} />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
