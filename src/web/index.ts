"use client";

// Client entry: screens, providers, containers, editors, selectors and hooks. ./core.ts stays server-safe.

export { CrmModules, CRM_MODULE_NAMES, type CrmModuleName } from "./crm.registry";
export {
  configureCrmUi,
  getCrmUiConfig,
  type CrmDetailSectionProps,
  type CrmFormSectionProps,
  type CrmHeaderAction,
  type CrmOpportunityEditorSection,
  type CrmTab,
  type CrmTranslate,
  type CrmUiConfig,
} from "./config/crm.ui.config";

// Account
export { AccountProvider, useAccountContext } from "./account/contexts/AccountContext";
export { default as AccountContainer } from "./account/components/containers/AccountContainer";
export { default as AccountListContainer } from "./account/components/containers/AccountListContainer";
export { AccountContent } from "./account/components/details/AccountContent";
export { default as AccountDetails } from "./account/components/details/AccountDetails";
export { AccountSummaryCard } from "./account/components/details/AccountSummaryCard";
export { default as AccountDeleter } from "./account/components/forms/AccountDeleter";
export { default as AccountEditor } from "./account/components/forms/AccountEditor";
export {
  default as AccountFormContent,
  type AccountFormContentHandle,
} from "./account/components/forms/AccountFormContent";
export { default as AccountMultiSelector } from "./account/components/forms/AccountMultiSelector";
export { default as AccountSelector } from "./account/components/forms/AccountSelector";
export { AccountCrmStatusSelect } from "./account/components/inline/AccountCrmStatusSelect";
export { default as AccountList } from "./account/components/lists/AccountList";
export { useAccountTableStructure } from "./account/hooks/useAccountTableStructure";

// Person
export { PersonProvider, usePersonContext } from "./person/contexts/PersonContext";
export { default as PersonContainer } from "./person/components/containers/PersonContainer";
export { default as PersonListContainer } from "./person/components/containers/PersonListContainer";
export { PersonContent } from "./person/components/details/PersonContent";
export { default as PersonDetails } from "./person/components/details/PersonDetails";
export {
  default as PersonContactDetailsStep,
  type PersonContactDetailsHandle,
} from "./person/components/forms/PersonContactDetailsStep";
export { default as PersonDeleter } from "./person/components/forms/PersonDeleter";
export { default as PersonEditor } from "./person/components/forms/PersonEditor";
export {
  default as PersonFormContent,
  type PersonFormContentHandle,
} from "./person/components/forms/PersonFormContent";
export { default as PersonMultiSelector } from "./person/components/forms/PersonMultiSelector";
export { default as PersonSelector } from "./person/components/forms/PersonSelector";
export { default as PersonList } from "./person/components/lists/PersonList";
export { usePersonTableStructure } from "./person/hooks/usePersonTableStructure";

// ContactDetail
export { ContactDetailProvider, useContactDetailContext } from "./contact-detail/contexts/ContactDetailContext";
export { default as ContactDetailContainer } from "./contact-detail/components/containers/ContactDetailContainer";
export { default as ContactDetailListContainer } from "./contact-detail/components/containers/ContactDetailListContainer";
export { default as ContactDetailDetails } from "./contact-detail/components/details/ContactDetailDetails";
export { default as ContactDetailAdder } from "./contact-detail/components/forms/ContactDetailAdder";
export { default as ContactDetailDeleter } from "./contact-detail/components/forms/ContactDetailDeleter";
export { default as ContactDetailEditor } from "./contact-detail/components/forms/ContactDetailEditor";
export { default as ContactDetailMultiSelector } from "./contact-detail/components/forms/ContactDetailMultiSelector";
export { default as ContactDetailSelector } from "./contact-detail/components/forms/ContactDetailSelector";
export { default as ContactDetailList } from "./contact-detail/components/lists/ContactDetailList";
export { useContactDetailTableStructure } from "./contact-detail/hooks/useContactDetailTableStructure";

// Location
export { LocationProvider, useLocationContext } from "./location/contexts/LocationContext";
export { default as LocationContainer } from "./location/components/containers/LocationContainer";
export { default as LocationListContainer } from "./location/components/containers/LocationListContainer";
export { default as LocationDetails } from "./location/components/details/LocationDetails";
export { default as LocationAdder } from "./location/components/forms/LocationAdder";
export { default as LocationDeleter } from "./location/components/forms/LocationDeleter";
export { default as LocationEditor } from "./location/components/forms/LocationEditor";
export { default as LocationMultiSelector } from "./location/components/forms/LocationMultiSelector";
export { default as LocationSelector } from "./location/components/forms/LocationSelector";
export { default as LocationList } from "./location/components/lists/LocationList";
export { useLocationTableStructure } from "./location/hooks/useLocationTableStructure";

// Pipeline
export { PipelineProvider, usePipelineContext } from "./pipeline/contexts/PipelineContext";
export { default as PipelineKanbanBoard } from "./pipeline/components/PipelineKanbanBoard";
export { default as PipelineStageColumn } from "./pipeline/components/PipelineStageColumn";
export { default as PipelineStageDots } from "./pipeline/components/PipelineStageDots";
export { default as PipelineStats } from "./pipeline/components/PipelineStats";
export { default as PipelineContainer } from "./pipeline/components/containers/PipelineContainer";
export { default as PipelineListContainer } from "./pipeline/components/containers/PipelineListContainer";
export { default as PipelineDeleter } from "./pipeline/components/forms/PipelineDeleter";
export { default as PipelineEditor } from "./pipeline/components/forms/PipelineEditor";
export { default as PipelineMultiSelector } from "./pipeline/components/forms/PipelineMultiSelector";
export { default as PipelineSelector } from "./pipeline/components/forms/PipelineSelector";
export { default as PipelineStageEditor } from "./pipeline/components/forms/PipelineStageEditor";
export { default as PipelineList } from "./pipeline/components/lists/PipelineList";
export { usePipelineTableStructure } from "./pipeline/hooks/usePipelineTableStructure";

// PipelineStage
export { default as PipelineStageMultiSelector } from "./pipeline-stage/components/forms/PipelineStageMultiSelector";
export { default as PipelineStageSelector } from "./pipeline-stage/components/forms/PipelineStageSelector";

// Opportunity
export { OpportunityProvider, useOpportunityContext } from "./opportunity/contexts/OpportunityContext";
export { default as OpportunityContainer } from "./opportunity/components/containers/OpportunityContainer";
export { default as OpportunityListContainer } from "./opportunity/components/containers/OpportunityListContainer";
export { OpportunityContent } from "./opportunity/components/details/OpportunityContent";
export { default as OpportunityDeleter } from "./opportunity/components/forms/OpportunityDeleter";
export { default as OpportunityEditor } from "./opportunity/components/forms/OpportunityEditor";
export { default as OpportunityMultiSelector } from "./opportunity/components/forms/OpportunityMultiSelector";
export { default as OpportunityPersonSelector } from "./opportunity/components/forms/OpportunityPersonSelector";
export { default as OpportunitySelector } from "./opportunity/components/forms/OpportunitySelector";
export { OpportunityPipelineStageSelect } from "./opportunity/components/inline/OpportunityPipelineStageSelect";
export { default as OpportunityList } from "./opportunity/components/lists/OpportunityList";
export { useOpportunityTableStructure } from "./opportunity/hooks/useOpportunityTableStructure";
