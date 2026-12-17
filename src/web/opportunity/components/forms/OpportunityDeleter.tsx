"use client";

import { OpportunityInterface } from "../../data/OpportunityInterface";
import { OpportunityService } from "../../data/OpportunityService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";

import { useTranslations } from "next-intl";
import { CrmModules } from "../../../crm.registry";

type OpportunityDeleterProps = {
  opportunity: OpportunityInterface;
};

function OpportunityDeleterInternal({ opportunity }: OpportunityDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!opportunity) return null;

  return (
    <CommonDeleter
      testId="opportunity-delete"
      type={CrmModules.Opportunity.name}
      deleteFunction={() => OpportunityService.delete({ opportunityId: opportunity.id })}
      redirectTo={generateUrl({ page: CrmModules.Opportunity })}
    />
  );
}

export default function OpportunityDeleter(props: OpportunityDeleterProps) {
  const { hasPermissionToModule } = useCurrentUserContext();

  if (!hasPermissionToModule({ module: CrmModules.Opportunity, action: Action.Delete, data: props.opportunity }))
    return null;

  return <OpportunityDeleterInternal {...props} />;
}
