// Server-safe entry: configuration, models, interfaces, services, fields, module factories and shared values.
// Nothing here is a client component; screens, containers, contexts and hooks live in ./index.ts.

export * from "../shared";

export * from "./config/crm.config";
export * from "./config/crm.modules";
export * from "./common/related.form";

// Account
export { Account } from "./account/data/Account";
export * from "./account/data/AccountInterface";
export { AccountService } from "./account/data/AccountService";
export { AccountFields } from "./account/data/AccountFields";
export { AccountModule } from "./account/AccountModule";

// Person
export { Person } from "./person/data/Person";
export * from "./person/data/PersonInterface";
export { PersonService } from "./person/data/PersonService";
export { PersonFields } from "./person/data/PersonFields";
export { PersonModule } from "./person/PersonModule";

// ContactDetail
export { ContactDetail } from "./contact-detail/data/ContactDetail";
export * from "./contact-detail/data/ContactDetailInterface";
export { ContactDetailService } from "./contact-detail/data/ContactDetailService";
export { ContactDetailFields } from "./contact-detail/data/ContactDetailFields";
export { ContactDetailModule } from "./contact-detail/ContactDetailModule";

// Location
export { Location } from "./location/data/Location";
export * from "./location/data/LocationInterface";
export { LocationService } from "./location/data/LocationService";
export { LocationFields } from "./location/data/LocationFields";
export { LocationModule } from "./location/LocationModule";

// Pipeline
export { Pipeline } from "./pipeline/data/Pipeline";
export * from "./pipeline/data/PipelineInterface";
export { PipelineService } from "./pipeline/data/PipelineService";
export { PipelineFields } from "./pipeline/data/PipelineFields";
export { PipelineModule } from "./pipeline/PipelineModule";

// PipelineStage
export { PipelineStage } from "./pipeline-stage/data/PipelineStage";
export * from "./pipeline-stage/data/PipelineStageInterface";
export { PipelineStageService } from "./pipeline-stage/data/PipelineStageService";
export { PipelineStageModule } from "./pipeline-stage/PipelineStageModule";
export * from "./pipeline-stage/data/PipelineStageColors";
export { sortPipelineStages } from "./pipeline-stage/data/PipelineStageSort";

// Opportunity
export { Opportunity } from "./opportunity/data/Opportunity";
export * from "./opportunity/data/OpportunityInterface";
export { OpportunityService } from "./opportunity/data/OpportunityService";
export { OpportunityFields } from "./opportunity/data/OpportunityFields";
export { OpportunityModule } from "./opportunity/OpportunityModule";
