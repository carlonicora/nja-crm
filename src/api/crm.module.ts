import {
  type AbstractService,
  AuditModule,
  GraphDescriptorRegistry,
  GraphModule,
  modelRegistry,
  S3Module,
} from "@carlonicora/nestjs-neo4jsonapi";
import type { EntityDescriptor } from "@carlonicora/nestjs-neo4jsonapi";
import { DynamicModule, Inject, Module, OnModuleInit, Provider, Type } from "@nestjs/common";
import { ModuleRef } from "@nestjs/core";
import { CRM_MODULE_IDS } from "../shared/crm.module.ids";
import { ACCOUNT_ROUTE_KINDS, buildAccountController } from "./account/controllers/account.controller";
import { buildAccountDtos } from "./account/dtos/account.dtos";
import { AccountRepository } from "./account/repositories/account.repository";
import { AccountService } from "./account/services/account.service";
import {
  ACCOUNT_DESCRIPTOR,
  CONTACT_DETAIL_DESCRIPTOR,
  CRM_BEFORE_DELETE_ACCOUNT,
  CRM_CONFIG,
  type CrmEntityKey,
  type CrmModuleConfig,
  type CrmRouteKind,
  LOCATION_DESCRIPTOR,
  OPPORTUNITY_DESCRIPTOR,
  PERSON_DESCRIPTOR,
  PIPELINE_DESCRIPTOR,
  PIPELINE_STAGE_DESCRIPTOR,
} from "./config/crm.config";
import { buildCrmDescriptors, type CrmDescriptors } from "./config/crm.descriptors";
import type { CrmWriteDtos } from "./common/dtos";
import {
  buildContactDetailController,
  CONTACT_DETAIL_ROUTE_KINDS,
} from "./contact-detail/controllers/contact-detail.controller";
import { buildContactDetailDtos } from "./contact-detail/dtos/contact-detail.dtos";
import { ContactDetailRepository } from "./contact-detail/repositories/contact-detail.repository";
import { ContactDetailService } from "./contact-detail/services/contact-detail.service";
import { buildLocationController, LOCATION_ROUTE_KINDS } from "./location/controllers/location.controller";
import { buildLocationDtos } from "./location/dtos/location.dtos";
import { LocationRepository } from "./location/repositories/location.repository";
import { LocationService } from "./location/services/location.service";
import { buildOpportunityController, OPPORTUNITY_ROUTE_KINDS } from "./opportunity/controllers/opportunity.controller";
import { buildOpportunityDtos } from "./opportunity/dtos/opportunity.dtos";
import { OpportunityRepository } from "./opportunity/repositories/opportunity.repository";
import { OpportunityService } from "./opportunity/services/opportunity.service";
import { buildPersonController, PERSON_ROUTE_KINDS } from "./person/controllers/person.controller";
import { buildPersonDtos } from "./person/dtos/person.dtos";
import { PersonRepository } from "./person/repositories/person.repository";
import { PersonService } from "./person/services/person.service";
import {
  buildPipelineStageController,
  PIPELINE_STAGE_ROUTE_KINDS,
} from "./pipeline-stage/controllers/pipeline-stage.controller";
import { buildPipelineStageDtos } from "./pipeline-stage/dtos/pipeline-stage.dtos";
import { PipelineStageRepository } from "./pipeline-stage/repositories/pipeline-stage.repository";
import { PipelineStageService } from "./pipeline-stage/services/pipeline-stage.service";
import { buildPipelineController, PIPELINE_ROUTE_KINDS } from "./pipeline/controllers/pipeline.controller";
import { buildPipelineDtos } from "./pipeline/dtos/pipeline.dtos";
import { PipelineRepository } from "./pipeline/repositories/pipeline.repository";
import { PipelineService } from "./pipeline/services/pipeline.service";

interface CrmEntityEntry {
  token: symbol;
  moduleId: string;
  repository: Type<unknown>;
  service: Type<AbstractService<any, any>>;
  kinds: Record<string, CrmRouteKind>;
  dtos: (config: CrmModuleConfig) => CrmWriteDtos;
  controller: (config: CrmModuleConfig, descriptors: CrmDescriptors, dtos: CrmWriteDtos) => Type<unknown>;
}

/** The seven entities, in the order their descriptors are built. */
const ENTITIES: Record<CrmEntityKey, CrmEntityEntry> = {
  contactDetail: {
    token: CONTACT_DETAIL_DESCRIPTOR,
    moduleId: CRM_MODULE_IDS.ContactDetail,
    repository: ContactDetailRepository,
    service: ContactDetailService,
    kinds: CONTACT_DETAIL_ROUTE_KINDS,
    dtos: buildContactDetailDtos,
    controller: buildContactDetailController,
  },
  location: {
    token: LOCATION_DESCRIPTOR,
    moduleId: CRM_MODULE_IDS.Location,
    repository: LocationRepository,
    service: LocationService,
    kinds: LOCATION_ROUTE_KINDS,
    dtos: buildLocationDtos,
    controller: buildLocationController,
  },
  account: {
    token: ACCOUNT_DESCRIPTOR,
    moduleId: CRM_MODULE_IDS.Account,
    repository: AccountRepository,
    service: AccountService,
    kinds: ACCOUNT_ROUTE_KINDS,
    dtos: buildAccountDtos,
    controller: buildAccountController,
  },
  person: {
    token: PERSON_DESCRIPTOR,
    moduleId: CRM_MODULE_IDS.Person,
    repository: PersonRepository,
    service: PersonService,
    kinds: PERSON_ROUTE_KINDS,
    dtos: buildPersonDtos,
    controller: buildPersonController,
  },
  pipeline: {
    token: PIPELINE_DESCRIPTOR,
    moduleId: CRM_MODULE_IDS.Pipeline,
    repository: PipelineRepository,
    service: PipelineService,
    kinds: PIPELINE_ROUTE_KINDS,
    dtos: buildPipelineDtos,
    controller: buildPipelineController,
  },
  pipelineStage: {
    token: PIPELINE_STAGE_DESCRIPTOR,
    moduleId: CRM_MODULE_IDS.PipelineStage,
    repository: PipelineStageRepository,
    service: PipelineStageService,
    kinds: PIPELINE_STAGE_ROUTE_KINDS,
    dtos: buildPipelineStageDtos,
    controller: buildPipelineStageController,
  },
  opportunity: {
    token: OPPORTUNITY_DESCRIPTOR,
    moduleId: CRM_MODULE_IDS.Opportunity,
    repository: OpportunityRepository,
    service: OpportunityService,
    kinds: OPPORTUNITY_ROUTE_KINDS,
    dtos: buildOpportunityDtos,
    controller: buildOpportunityController,
  },
};

const KEYS = Object.keys(ENTITIES) as CrmEntityKey[];

/** Every route of the generated to-one handlers is an "update"; the fixed handlers' kinds are listed. */
function validateDecorators(decorators: CrmModuleConfig["decorators"] = {}): void {
  for (const [key, value] of Object.entries(decorators)) {
    if (!Object.prototype.hasOwnProperty.call(ENTITIES, key))
      throw new Error(`nja-crm: unknown controller key "${key}"`);
    const kinds = new Set(Object.values(ENTITIES[key as CrmEntityKey].kinds));
    for (const kind of Object.keys(value?.routes ?? {}))
      if (!kinds.has(kind as CrmRouteKind)) throw new Error(`nja-crm: controller "${key}" has no "${kind}" route`);
  }
}

/**
 * Accounts, people, locations, contact details, pipelines, pipeline stages and opportunities,
 * configured per app. Descriptors, DTO classes and controller classes are built here, in
 * `forRoot`, never at import time.
 */
@Module({})
export class CrmModule implements OnModuleInit {
  constructor(
    @Inject(CRM_CONFIG) private readonly config: CrmModuleConfig,
    private readonly moduleRef: ModuleRef,
  ) {}

  static forRoot(config: CrmModuleConfig = {}): DynamicModule {
    const descriptors = buildCrmDescriptors(config); // validates the configuration
    validateDecorators(config.decorators);

    const controllers = KEYS.map((key) => ENTITIES[key].controller(config, descriptors, ENTITIES[key].dtos(config)));

    const beforeDelete = config.guards?.account?.beforeDelete;
    const providers: Provider[] = [
      { provide: CRM_CONFIG, useValue: config },
      ...KEYS.map((key) => ({ provide: ENTITIES[key].token, useValue: descriptors[key] })),
      ...KEYS.map((key) => descriptors[key].model.serialiser as Type<unknown>),
      ...KEYS.map((key) => ENTITIES[key].repository),
      ...KEYS.map((key) => ENTITIES[key].service),
      ...(beforeDelete ? [beforeDelete, { provide: CRM_BEFORE_DELETE_ACCOUNT, useExisting: beforeDelete }] : []),
    ];

    return {
      module: CrmModule,
      global: true,
      controllers,
      providers,
      imports: [AuditModule, GraphModule, S3Module, ...(config.imports ?? [])],
      // The services only: app code reads and writes CRM records through them, never through a
      // repository, the configuration or a descriptor token.
      exports: KEYS.map((key) => ENTITIES[key].service),
    };
  }

  onModuleInit(): void {
    const descriptors = buildCrmDescriptors(this.config); // memoised: the objects forRoot provided
    // Resolved here, never in the constructor (moduleRef.get there returns Nest's placeholder).
    const graph = this.moduleRef.get(GraphDescriptorRegistry, { strict: false });
    for (const key of KEYS) {
      const descriptor: EntityDescriptor<any, any> = descriptors[key];
      modelRegistry.register(descriptor.model);
      graph.register({
        descriptor,
        moduleId: ENTITIES[key].moduleId,
        service: this.moduleRef.get(ENTITIES[key].service, { strict: false }),
      });
    }
  }
}
