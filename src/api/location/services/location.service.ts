import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { AuditService, JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";
import { LOCATION_DESCRIPTOR, CRM_CONFIG, type CrmModuleConfig } from "../../config/crm.config";
import type { CrmDescriptor } from "../../config/crm.descriptors";
import { CrmService } from "../../common/to-one.service";
import { Location } from "../entities/location";
import { LocationRepository } from "../repositories/location.repository";

@Injectable()
export class LocationService extends CrmService<Location> {
  constructor(
    jsonApiService: JsonApiService,
    private readonly locationRepository: LocationRepository,
    clsService: ClsService,
    auditService: AuditService,
    @Inject(LOCATION_DESCRIPTOR) protected readonly descriptor: CrmDescriptor<Location>,
    @Inject(CRM_CONFIG) protected readonly config: CrmModuleConfig,
  ) {
    super(jsonApiService, locationRepository, clsService, descriptor.model, auditService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - createFromDTO, putFromDTO, patchFromDTO
  // - findByRelated

  // Add custom business logic methods here if needed
}
