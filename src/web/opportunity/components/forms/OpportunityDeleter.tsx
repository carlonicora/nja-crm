"use client";

import { OpportunityInterface } from "../../data/OpportunityInterface";
import { OpportunityService } from "../../data/OpportunityService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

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
      type={CrmModules.Opportunity.name}
      deleteFunction={() => OpportunityService.delete({ opportunityId: opportunity.id })}
      redirectTo={generateUrl({ page: CrmModules.Opportunity })}
    />
  );
}

export default function OpportunityDeleter(props: OpportunityDeleterProps) {
  return <OpportunityDeleterInternal {...props} />;
}
