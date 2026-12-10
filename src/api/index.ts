export * from "../shared";

export { CrmModule } from "./crm.module";
export * from "./config/crm.config";
export * from "./config/crm.descriptors";

// Metas
export { accountMeta } from "./account/entities/account.meta";
export { contactDetailMeta } from "./contact-detail/entities/contact-detail.meta";
export { locationMeta } from "./location/entities/location.meta";
export { opportunityMeta } from "./opportunity/entities/opportunity.meta";
export { personMeta } from "./person/entities/person.meta";
export { pipelineMeta } from "./pipeline/entities/pipeline.meta";
export { pipelineStageMeta } from "./pipeline-stage/entities/pipeline-stage.meta";

// Entity types and descriptor builders
export { buildAccountDescriptor } from "./account/entities/account";
export type { Account } from "./account/entities/account";
export { buildContactDetailDescriptor } from "./contact-detail/entities/contact-detail";
export type { ContactDetail } from "./contact-detail/entities/contact-detail";
export { buildLocationDescriptor } from "./location/entities/location";
export type { Location } from "./location/entities/location";
export { buildOpportunityDescriptor } from "./opportunity/entities/opportunity";
export type { Opportunity } from "./opportunity/entities/opportunity";
export { buildPersonDescriptor } from "./person/entities/person";
export type { Person } from "./person/entities/person";
export { buildPipelineDescriptor } from "./pipeline/entities/pipeline";
export type { Pipeline } from "./pipeline/entities/pipeline";
export { buildPipelineStageDescriptor } from "./pipeline-stage/entities/pipeline-stage";
export type { PipelineStage } from "./pipeline-stage/entities/pipeline-stage";

// Repositories and services
export { AccountRepository } from "./account/repositories/account.repository";
export { AccountService } from "./account/services/account.service";
export { ContactDetailRepository } from "./contact-detail/repositories/contact-detail.repository";
export { ContactDetailService } from "./contact-detail/services/contact-detail.service";
export { LocationRepository } from "./location/repositories/location.repository";
export { LocationService } from "./location/services/location.service";
export { OpportunityRepository } from "./opportunity/repositories/opportunity.repository";
export { OpportunityService } from "./opportunity/services/opportunity.service";
export { PersonRepository } from "./person/repositories/person.repository";
export { PersonService } from "./person/services/person.service";
export { PipelineRepository } from "./pipeline/repositories/pipeline.repository";
export { PipelineService } from "./pipeline/services/pipeline.service";
export { PipelineStageRepository } from "./pipeline-stage/repositories/pipeline-stage.repository";
export { PipelineStageService } from "./pipeline-stage/services/pipeline-stage.service";

// Static DTO classes
export * from "./account/dtos/account.dto";
export * from "./account/dtos/account.post.dto";
export * from "./account/dtos/account.put.dto";
export * from "./account/dtos/account.patch.dto";
export * from "./account/dtos/account.relationship.dto";
export * from "./contact-detail/dtos/contact-detail.dto";
export * from "./contact-detail/dtos/contact-detail.post.dto";
export * from "./contact-detail/dtos/contact-detail.put.dto";
export * from "./location/dtos/location.dto";
export * from "./location/dtos/location.post.dto";
export * from "./location/dtos/location.put.dto";
export * from "./pipeline/dtos/pipeline.dto";
export * from "./pipeline/dtos/pipeline.post.dto";
export * from "./pipeline/dtos/pipeline.put.dto";
export * from "./pipeline-stage/dtos/pipeline-stage.dto";
export * from "./pipeline-stage/dtos/pipeline-stage.post.dto";
export * from "./pipeline-stage/dtos/pipeline-stage.put.dto";
export * from "./person/dtos/person.dto";
export * from "./person/dtos/person.patch.dto";
export * from "./person/dtos/person.relationship.dto";
// PersonAccountMetaDTO and PersonAccountRelationshipDTO are declared in post and put: exported once, from post.
export {
  PersonAccountMetaDTO,
  PersonAccountRelationshipDTO,
  PersonPostAttributesDTO,
  PersonPostRelationshipsDTO,
  PersonPostDataDTO,
  PersonPostDTO,
} from "./person/dtos/person.post.dto";
export {
  PersonPutAttributesDTO,
  PersonPutRelationshipsDTO,
  PersonPutDataDTO,
  PersonPutDTO,
} from "./person/dtos/person.put.dto";
export * from "./opportunity/dtos/opportunity.dto";
export * from "./opportunity/dtos/opportunity.patch.dto";
// OpportunityPersonsMetaDTO, OpportunityPersonsItemDTO and OpportunityPersonsDataDTO are declared in
// more than one file: exported once, from post.
export {
  OpportunityPersonsMetaDTO,
  OpportunityPersonsItemDTO,
  OpportunityPersonsDataDTO,
  OpportunityPostAttributesDTO,
  OpportunityPostRelationshipsDTO,
  OpportunityPostDataDTO,
  OpportunityPostDTO,
} from "./opportunity/dtos/opportunity.post.dto";
export {
  OpportunityPutAttributesDTO,
  OpportunityPutRelationshipsDTO,
  OpportunityPutDataDTO,
  OpportunityPutDTO,
} from "./opportunity/dtos/opportunity.put.dto";
export {
  OpportunityPersonsAddItemDTO,
  OpportunityPersonsAddDTO,
  OpportunityPersonsAddSingleDataDTO,
  OpportunityPersonsAddSingleDTO,
  OpportunityPersonsRemoveItemDTO,
  OpportunityPersonsRemoveDTO,
} from "./opportunity/dtos/opportunity.relationship.dto";

// Seed
export { crmModuleSeedQueries, CRM_MODULE_SEED_QUERY } from "../seed/crm.module.seed";
export type { CrmSeedQuery } from "../seed/crm.module.seed";
