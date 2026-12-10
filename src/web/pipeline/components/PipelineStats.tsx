"use client";

import { OpportunityInterface } from "../../opportunity/data/OpportunityInterface";
import { Card, CardContent } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { getCrmUiConfig } from "../../config/crm.ui.config";

type PipelineStatsProps = {
  opportunities: OpportunityInterface[];
  currency: string;
};

export default function PipelineStats({ opportunities, currency }: PipelineStatsProps) {
  const t = useTranslations();
  const { formatCurrency } = getCrmUiConfig().helpers;

  const stats = useMemo(() => {
    const effectiveValue = (o: OpportunityInterface): number => o.effective_value ?? o.value ?? 0;

    const won = opportunities.filter((o) => o.pipelineStage.is_won);
    const open = opportunities.filter((o) => !o.pipelineStage.is_won && !o.pipelineStage.is_lost);
    const uniqueAccounts = new Set(opportunities.map((o) => o.account.id)).size;
    const totalValue = open.reduce((sum, o) => sum + effectiveValue(o), 0);
    const totalSales = won.reduce((sum, o) => sum + effectiveValue(o), 0);

    return {
      count: opportunities.length,
      totalValue,
      wonCount: won.length,
      uniqueAccounts,
      totalSales,
    };
  }, [opportunities]);

  return (
    <div className="grid grid-cols-5 gap-4 p-4">
      <Card>
        <CardContent className="flex w-full flex-col gap-y-1 p-4">
          <div className="w-full text-center text-3xl">{stats.count}</div>
          <div className="text-muted-foreground w-full text-center text-sm">
            {t("entities.opportunities", { count: 2 })}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex w-full flex-col gap-y-1 p-4">
          <div className="w-full text-center text-3xl">{formatCurrency(stats.totalValue, currency)}</div>
          <div className="text-muted-foreground w-full text-center text-sm">{t("features.pipeline.labels.value")}</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex w-full flex-col gap-y-1 p-4">
          <div className="w-full text-center text-3xl">{stats.wonCount}</div>
          <div className="text-muted-foreground w-full text-center text-sm">
            {t("features.pipeline.labels.opportunities_won")}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex w-full flex-col gap-y-1 p-4">
          <div className="w-full text-center text-3xl">{stats.uniqueAccounts}</div>
          <div className="text-muted-foreground w-full text-center text-sm">{t("entities.accounts", { count: 2 })}</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex w-full flex-col gap-y-1 p-4">
          <div className="w-full text-center text-3xl">{formatCurrency(stats.totalSales, currency)}</div>
          <div className="text-muted-foreground w-full text-center text-sm">{t("features.pipeline.labels.sales")}</div>
        </CardContent>
      </Card>
    </div>
  );
}
