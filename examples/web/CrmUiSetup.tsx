"use client";

import {
  configureCrmUi,
  type CrmDetailSectionProps,
  type CrmFormSectionProps,
  type CrmOpportunityEditorSection,
} from "@carlonicora/nja-crm/web";
import type { AccountInterface, OpportunityInterface } from "@carlonicora/nja-crm/web/core";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { Button, FormInput, Link } from "@carlonicora/nextjs-jsonapi/components";
import { Modules, type ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { StarIcon } from "lucide-react";
import { useTranslations } from "next-intl";

type Project = ApiDataInterface & { name: string; budget?: number };

const formatCurrency = (cents: number, currency = "EUR", locale = "en"): string =>
  new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);

function FavouriteToggle({ moduleName }: { moduleName: string }) {
  return <StarIcon aria-label={moduleName} className="h-4 w-4" />;
}

function AccountReferenceSection({ form, fieldPrefix }: CrmFormSectionProps) {
  return <FormInput form={form} id={`${fieldPrefix ?? ""}reference`} name="Reference" />;
}

// Links to the account's main project through the app's Project module, never a literal path.
function MainProjectLink({ account }: { account: AccountInterface }) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const project = account.related<Project>("mainProject");
  if (!project) return null;

  return (
    <Link href={generateUrl({ page: Modules.Project, id: project.id })}>{t("entities.projects", { count: 1 })}</Link>
  );
}

function OpportunityProjectCell({ record }: CrmDetailSectionProps<OpportunityInterface>) {
  return <div>{record.related<Project>("project")?.name ?? "-"}</div>;
}

function OpportunityProjectBudget({ record }: CrmDetailSectionProps<OpportunityInterface>) {
  const budget = record.related<Project>("project")?.budget;
  return budget === undefined ? null : <section>{formatCurrency(budget)}</section>;
}

// Shows the linked project's budget under the notes, with a button that copies it into the deal value.
const projectBudgetSection: CrmOpportunityEditorSection = {
  useSection: ({ opportunity, setValue }) => {
    const budget = opportunity?.related<Project>("project")?.budget;
    return {
      afterSource: null,
      afterNotes:
        budget === undefined ? null : (
          <Button type="button" variant="outline" onClick={() => setValue(String(budget))}>
            {formatCurrency(budget)}
          </Button>
        ),
      isDirty: false,
      validate: async () => true,
      save: async () => {},
      reset: () => {},
    };
  },
};

const hasCode = (error: unknown, code: string): boolean =>
  typeof error === "object" && error !== null && (error as { code?: unknown }).code === code;

configureCrmUi({
  helpers: {
    revalidatePaths: async () => {},
    FavouriteToggle,
    formatCurrency,
    parseCurrencyInput: (input) => Math.round(Number(input.replace(",", ".")) * 100),
    centsToInputValue: (cents) => (cents / 100).toFixed(2),
  },
  account: {
    tabs: [
      {
        key: "projects",
        label: (t) => t("entities.projects"),
        content: (account) => (
          <ul>
            {account.relatedMany<Project>("sponsoredProjects").map((project) => (
              <li key={project.id}>{project.name}</li>
            ))}
          </ul>
        ),
        visible: (account) => account.relatedMany("sponsoredProjects").length > 0,
      },
    ],
    headerActions: [
      {
        key: "open-main-project",
        render: (account) => <MainProjectLink account={account} />,
        visible: (account) => account.related("mainProject") !== undefined,
      },
    ],
    formSections: [AccountReferenceSection],
    detailFields: (account, t) => [
      { key: "mainProject", label: t("entities.projects"), value: account.related<Project>("mainProject")?.name },
    ],
    errorTranslator: (error, t) =>
      hasCode(error, "ACCOUNT_HAS_PROJECTS") ? new Error(t("features.project.errors.account_has_projects")) : error,
  },
  person: {
    tabs: [{ key: "projects", label: (t) => t("entities.projects"), content: (person) => <div>{person.id}</div> }],
  },
  opportunity: {
    tabs: [
      {
        key: "project",
        label: (t) => t("entities.projects"),
        content: (opportunity) => <OpportunityProjectBudget record={opportunity} />,
      },
    ],
    editorSection: projectBudgetSection,
    detailFields: OpportunityProjectCell,
    detailSections: [OpportunityProjectBudget],
  },
});

export function CrmUiSetup(): null {
  return null;
}
