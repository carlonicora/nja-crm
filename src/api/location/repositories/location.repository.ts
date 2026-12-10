import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { CrmRepository } from "../../common/to-one.repository";
import { CRM_CONFIG, LOCATION_DESCRIPTOR, type CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { Location } from "../entities/location";

@Injectable()
export class LocationRepository extends CrmRepository<Location> {
  constructor(
    neo4j: Neo4jService,
    securityService: SecurityService,
    clsService: ClsService,
    @Inject(LOCATION_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<Location>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
  ) {
    super(neo4j, securityService, clsService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated
  // - onModuleInit (creates constraints and indexes)
}
