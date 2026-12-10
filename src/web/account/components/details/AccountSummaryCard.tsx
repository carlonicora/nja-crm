"use client";

import { AccountInterface } from "../../data/AccountInterface";
import { cn } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import Image from "next/image";

type AccountSummaryCardProps = {
  account: AccountInterface;
  className?: string;
};

export function AccountSummaryCard({ account, className }: AccountSummaryCardProps) {
  const t = useTranslations();

  return (
    <div className={cn("bg-muted/50 mt-4 rounded-lg border p-4", className)}>
      <div className="flex items-center gap-x-4">
        {account.image && (
          <Image
            src={account.image}
            alt={account.name}
            width={48}
            height={48}
            className="h-12 w-12 rounded-full object-cover"
          />
        )}
        <div className="flex flex-col gap-y-1">
          <span className="font-semibold">{account.name}</span>
          <div className="text-muted-foreground flex gap-x-4 text-sm">
            {account.account_types && account.account_types.length > 0 && (
              <span>
                {account.account_types
                  .map((role) => t("features.account.fields.account_types.value", { value: role }))
                  .join(", ")}
              </span>
            )}
            {account.website && <span>{account.website}</span>}
            {account.legal_address && <span>{account.legal_address}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
