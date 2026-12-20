import { vi, describe, it, expect, beforeEach } from "vitest";
import type { Mocked } from "vitest";
import { ValidationPipe } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { AuditService, JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";
import { OpportunityPatchDTO } from "./opportunity.patch.dto";
import { buildOpportunityDtos } from "./opportunity.dtos";
import { OpportunityService } from "../services/opportunity.service";
import { OpportunityRepository } from "../repositories/opportunity.repository";
import { AccountRepository } from "../../account/repositories/account.repository";
import { PipelineStageRepository } from "../../pipeline-stage/repositories/pipeline-stage.repository";
import { CRM_CONFIG, OPPORTUNITY_DESCRIPTOR } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";

const IDS = {
  opportunity: "0b6d4a52-7a8e-4c1e-9d0f-1a2b3c4d5e01",
  account: "0b6d4a52-7a8e-4c1e-9d0f-1a2b3c4d5e02",
  person: "0b6d4a52-7a8e-4c1e-9d0f-1a2b3c4d5e03",
};

const pipe = new ValidationPipe({ whitelist: true, transform: true });

const patchBody = () => ({
  data: {
    type: "opportunities",
    id: IDS.opportunity,
    attributes: { name: "Deal" },
    relationships: {
      account: { data: { type: "accounts", id: IDS.account } },
      persons: { data: [{ type: "persons", id: IDS.person, meta: { is_primary: true } }] },
    },
  },
});

describe("opportunity PATCH keeps the descriptor relationship keys", () => {
  it.each([
    ["OpportunityPatchDTO", OpportunityPatchDTO],
    ["the configured PATCH DTO", buildOpportunityDtos({}).Patch],
  ])("%s keeps account and persons", async (_name, metatype) => {
    const body = await pipe.transform(patchBody(), { type: "body", metatype });

    expect(body.data.relationships.account.data.id).toBe(IDS.account);
    expect(body.data.relationships.persons.data[0].id).toBe(IDS.person);
    expect(body.data.relationships.persons.data[0].meta.is_primary).toBe(true);
  });

  describe("patchFromDTO writes account and persons", () => {
    let service: OpportunityService;
    let repository: Mocked<OpportunityRepository>;
    let jsonApiService: Mocked<JsonApiService>;

    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          OpportunityService,
          { provide: OPPORTUNITY_DESCRIPTOR, useValue: buildCrmDescriptors({}).opportunity },
          { provide: CRM_CONFIG, useValue: {} },
          { provide: AccountRepository, useValue: { findById: vi.fn() } },
          {
            provide: OpportunityRepository,
            useValue: { patch: vi.fn(), findById: vi.fn(), findCloseState: vi.fn().mockResolvedValue(null) },
          },
          { provide: PipelineStageRepository, useValue: { findKind: vi.fn().mockResolvedValue(null) } },
          { provide: JsonApiService, useValue: { buildSingle: vi.fn(), buildList: vi.fn() } },
          { provide: ClsService, useValue: { get: vi.fn(), set: vi.fn() } },
          { provide: AuditService, useValue: { logUpdate: vi.fn() } },
        ],
      }).compile();

      service = module.get(OpportunityService);
      repository = module.get(OpportunityRepository) as Mocked<OpportunityRepository>;
      jsonApiService = module.get(JsonApiService) as Mocked<JsonApiService>;
    });

    it("passes account and person to repository.patch", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue({ id: IDS.opportunity } as any);
      jsonApiService.buildSingle.mockReturnValue({ data: { type: "opportunities", id: IDS.opportunity } } as any);

      const body = await pipe.transform(patchBody(), { type: "body", metatype: OpportunityPatchDTO });
      await service.patchFromDTO(body);

      expect(repository.patch).toHaveBeenCalledWith(
        expect.objectContaining({
          id: IDS.opportunity,
          account: IDS.account,
          person: [IDS.person],
          personEdgeProps: { [IDS.person]: { is_primary: true } },
        }),
      );
    });
  });
});
