import { RequestMethod } from "@nestjs/common";
import type { CrmEntityKey } from "../config/crm.config";

/**
 * Every CRM route as neural-erp's seven controllers declared it before the move (64 routes), plus the
 * location PATCH added after it (65), plus the person image PATCH (66):
 * handler name → path (metas resolved), method and, where the handler has
 * `@HttpCode(HttpStatus.NO_CONTENT)`, status 204. The four tax handlers are keyed by the names
 * `addToOneRoutes` gives them. Test data for `crm.module.spec.ts`: a built controller must match it.
 */
export const CRM_ROUTES: Record<
  CrmEntityKey,
  Record<string, { path: string; method: RequestMethod; status?: number }>
> = {
  account: {
    findAll: { path: "accounts", method: RequestMethod.GET },
    findById: { path: "accounts/:accountId", method: RequestMethod.GET },
    create: { path: "accounts", method: RequestMethod.POST },
    update: { path: "accounts/:accountId", method: RequestMethod.PUT },
    patch: { path: "accounts/:accountId", method: RequestMethod.PATCH },
    delete: { path: "accounts/:accountId", method: RequestMethod.DELETE, status: 204 },
    findByContactDetail: { path: "contact-details/:contactDetailId/accounts", method: RequestMethod.GET },
    addContactdetails: { path: "accounts/:accountId/contact-details", method: RequestMethod.POST },
    removeContactdetails: { path: "accounts/:accountId/contact-details", method: RequestMethod.DELETE },
    addContactDetail: { path: "accounts/:accountId/contact-details/:contactDetailId", method: RequestMethod.POST },
    removeContactDetail: {
      path: "accounts/:accountId/contact-details/:contactDetailId",
      method: RequestMethod.DELETE,
      status: 204,
    },
    add_taxRate: { path: "accounts/:accountId/tax-rates/:taxRateId", method: RequestMethod.POST },
    remove_taxRate: { path: "accounts/:accountId/tax-rates/:taxRateId", method: RequestMethod.DELETE, status: 204 },
    add_taxExemption: { path: "accounts/:accountId/tax-exemptions/:taxExemptionId", method: RequestMethod.POST },
    remove_taxExemption: {
      path: "accounts/:accountId/tax-exemptions/:taxExemptionId",
      method: RequestMethod.DELETE,
      status: 204,
    },
  },
  contactDetail: {
    findAll: { path: "contact-details", method: RequestMethod.GET },
    findById: { path: "contact-details/:contactDetailId", method: RequestMethod.GET },
    create: { path: "contact-details", method: RequestMethod.POST },
    update: { path: "contact-details/:contactDetailId", method: RequestMethod.PUT },
    delete: { path: "contact-details/:contactDetailId", method: RequestMethod.DELETE, status: 204 },
  },
  location: {
    findAll: { path: "locations", method: RequestMethod.GET },
    findById: { path: "locations/:locationId", method: RequestMethod.GET },
    create: { path: "locations", method: RequestMethod.POST },
    update: { path: "locations/:locationId", method: RequestMethod.PUT },
    patch: { path: "locations/:locationId", method: RequestMethod.PATCH },
    delete: { path: "locations/:locationId", method: RequestMethod.DELETE, status: 204 },
    findByAccount: { path: "accounts/:accountId/locations", method: RequestMethod.GET },
    findByPerson: { path: "persons/:personId/locations", method: RequestMethod.GET },
  },
  opportunity: {
    findAll: { path: "opportunities", method: RequestMethod.GET },
    findById: { path: "opportunities/:opportunityId", method: RequestMethod.GET },
    create: { path: "opportunities", method: RequestMethod.POST },
    update: { path: "opportunities/:opportunityId", method: RequestMethod.PUT },
    patch: { path: "opportunities/:opportunityId", method: RequestMethod.PATCH },
    delete: { path: "opportunities/:opportunityId", method: RequestMethod.DELETE, status: 204 },
    findByAccount: { path: "accounts/:accountId/opportunities", method: RequestMethod.GET },
    findByPerson: { path: "persons/:personId/opportunities", method: RequestMethod.GET },
    findByPipelineStage: { path: "pipeline-stages/:pipelineStageId/opportunities", method: RequestMethod.GET },
    findByPipeline: { path: "pipelines/:pipelineId/opportunities", method: RequestMethod.GET },
    addPersons: { path: "opportunities/:opportunityId/persons", method: RequestMethod.POST },
    removePersons: { path: "opportunities/:opportunityId/persons", method: RequestMethod.DELETE },
    addPerson: { path: "opportunities/:opportunityId/persons/:personId", method: RequestMethod.POST },
    removePerson: {
      path: "opportunities/:opportunityId/persons/:personId",
      method: RequestMethod.DELETE,
      status: 204,
    },
  },
  person: {
    findAll: { path: "persons", method: RequestMethod.GET },
    findById: { path: "persons/:personId", method: RequestMethod.GET },
    create: { path: "persons", method: RequestMethod.POST },
    update: { path: "persons/:personId", method: RequestMethod.PUT },
    patch: { path: "persons/:personId", method: RequestMethod.PATCH },
    updatePersonImage: { path: "persons/:personId/image", method: RequestMethod.PATCH },
    delete: { path: "persons/:personId", method: RequestMethod.DELETE, status: 204 },
    findByAccount: { path: "accounts/:accountId/persons", method: RequestMethod.GET },
    findByContactDetail: { path: "contact-details/:contactDetailId/persons", method: RequestMethod.GET },
    addContactdetails: { path: "persons/:personId/contact-details", method: RequestMethod.POST },
    removeContactdetails: { path: "persons/:personId/contact-details", method: RequestMethod.DELETE },
    addContactDetail: { path: "persons/:personId/contact-details/:contactDetailId", method: RequestMethod.POST },
    removeContactDetail: {
      path: "persons/:personId/contact-details/:contactDetailId",
      method: RequestMethod.DELETE,
      status: 204,
    },
  },
  pipeline: {
    findAll: { path: "pipelines", method: RequestMethod.GET },
    findById: { path: "pipelines/:pipelineId", method: RequestMethod.GET },
    create: { path: "pipelines", method: RequestMethod.POST },
    update: { path: "pipelines/:pipelineId", method: RequestMethod.PUT },
    delete: { path: "pipelines/:pipelineId", method: RequestMethod.DELETE, status: 204 },
  },
  pipelineStage: {
    findAll: { path: "pipeline-stages", method: RequestMethod.GET },
    findById: { path: "pipeline-stages/:pipelineStageId", method: RequestMethod.GET },
    create: { path: "pipeline-stages", method: RequestMethod.POST },
    update: { path: "pipeline-stages/:pipelineStageId", method: RequestMethod.PUT },
    delete: { path: "pipeline-stages/:pipelineStageId", method: RequestMethod.DELETE, status: 204 },
    findByPipeline: { path: "pipelines/:pipelineId/pipeline-stages", method: RequestMethod.GET },
  },
};
