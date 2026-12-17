"use client";

import { OpportunityPipelineStageSelect } from "../inline/OpportunityPipelineStageSelect";
import { useOpportunityContext } from "../../contexts/OpportunityContext";
import { OpportunityInterface } from "../../data/OpportunityInterface";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { AttributeElement, Badge, BlockNoteEditorContainer, Link } from "@carlonicora/nextjs-jsonapi/components";
import { BuildingIcon, CalendarIcon, CheckCircleIcon, UserIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Fragment } from "react";
import { CrmModules } from "../../../crm.registry";
import { getCrmUiConfig } from "../../../config/crm.ui.config";

type OpportunityContentProps = {
  opportunity: OpportunityInterface;
};

export function OpportunityContent({ opportunity }: OpportunityContentProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const { reloadOpportunity } = useOpportunityContext();
  const { formatCurrency } = getCrmUiConfig().helpers;
  const { detailFields: DetailFields, detailSections = [] } = getCrmUiConfig().opportunity ?? {};
  const refreshKey = `${opportunity.id}:${opportunity.updatedAt.getTime()}`;

  return (
    <div className="flex flex-col gap-y-8">
      {/* Section 1: Hero */}
      <div className="flex flex-col gap-y-2">
        <div className="flex items-center gap-x-2">
          <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {t("features.opportunity.container.pipeline_stage")}
          </span>
          <OpportunityPipelineStageSelect
            opportunityId={opportunity.id}
            pipelineStage={opportunity.pipelineStage}
            onStageChanged={reloadOpportunity}
          />
        </div>

        <div className="flex items-center gap-x-2 text-sm">
          <BuildingIcon className="text-muted-foreground h-4 w-4 shrink-0" />
          <Link
            href={generateUrl({ page: CrmModules.Account, id: opportunity.account.id })}
            className="text-primary hover:underline"
          >
            {opportunity.account.name}
          </Link>
        </div>

        {opportunity.expected_close_date && (
          <div className="text-muted-foreground flex items-center gap-x-2 text-sm">
            <CalendarIcon className="h-4 w-4 shrink-0" />
            {t("features.opportunity.container.expected_close")}:{" "}
            <span className="text-foreground">{opportunity.expected_close_date.toLocaleDateString()}</span>
          </div>
        )}

        {(opportunity.pipelineStage.is_won || opportunity.pipelineStage.is_lost) && opportunity.closed_date && (
          <div className="text-muted-foreground flex items-center gap-x-2 text-sm">
            <CheckCircleIcon className="h-4 w-4 shrink-0" />
            {t("features.opportunity.fields.closed_date.label")}:{" "}
            <span className="text-foreground">{opportunity.closed_date.toLocaleDateString()}</span>
          </div>
        )}
      </div>

      {/* Section 2: Contacts */}
      {opportunity.persons.length > 0 && (
        <div className="flex flex-col gap-y-3">
          <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {t("features.opportunity.sections.contacts")}
          </h3>
          <div className="flex flex-col gap-y-2">
            {opportunity.persons.map((person) => (
              <div key={person.id} className="flex items-center gap-x-2 text-sm">
                <UserIcon className="text-muted-foreground h-4 w-4 shrink-0" />
                <Link
                  href={generateUrl({ page: CrmModules.Person, id: person.id })}
                  className="text-primary hover:underline"
                >
                  {person.name}
                </Link>
                {person.is_primary && (
                  <Badge variant="secondary">{t("features.opportunity.wizard.primary_contact")}</Badge>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 3: Details */}
      <div className="flex flex-col gap-y-3">
        <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          {t("features.opportunity.sections.details")}
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {opportunity.source && (
            <AttributeElement title={t("features.opportunity.fields.source.label")} value={opportunity.source} />
          )}
          {DetailFields && <DetailFields key={refreshKey} record={opportunity} />}
          {opportunity.value !== undefined && (
            <div data-testid="opportunity-detail-value">
              <AttributeElement
                title={t("features.opportunity.container.value")}
                value={formatCurrency(opportunity.value)}
              />
            </div>
          )}
        </div>
      </div>

      {detailSections.map((DetailSection, index) => (
        <Fragment key={index}>
          <DetailSection key={refreshKey} record={opportunity} />
        </Fragment>
      ))}

      {/* Section 4: Notes */}
      {opportunity.notes && (
        <AttributeElement
          title={t("features.opportunity.fields.notes.label")}
          value={
            <BlockNoteEditorContainer
              id={`opportunity-notes-${opportunity.id}`}
              type="opportunity"
              initialContent={opportunity.notes}
              size="sm"
            />
          }
        />
      )}
    </div>
  );
}
