import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { NotFoundException, ForbiddenException } from "@nestjs/common";
import { OpportunityService } from "./opportunity.service";
import { OpportunityRepository } from "../repositories/opportunity.repository";
import { AccountRepository } from "../../account/repositories/account.repository";
import { PipelineStageRepository } from "../../pipeline-stage/repositories/pipeline-stage.repository";
import { CRM_CONFIG, OPPORTUNITY_DESCRIPTOR } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { AuditService, JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";

describe("OpportunityService", () => {
  const descriptors = buildCrmDescriptors({});
  const OpportunityDescriptor = descriptors.opportunity;
  let service: OpportunityService;
  let repository: Mocked<OpportunityRepository>;
  let accountRepository: { findById: ReturnType<typeof vi.fn> };
  let pipelineStageRepository: { findKind: ReturnType<typeof vi.fn> };
  let jsonApiService: Mocked<JsonApiService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    opportunityId: "opportun-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    accountId: "account0-0001-4000-a000-0000000000001",
    personId: "person00-0001-4000-a000-0000000000001",
    pipelineStageId: "pipeline-0001-4000-a000-0000000000001",
  };

  const MOCK_OPPORTUNITY = {
    id: TEST_IDS.opportunityId,
    name: "test-name",
    value: 100,
    currency: "test-currency",
    expected_close_date: "2024-01-01",
    closed_date: "2024-01-01",
    source: "test-source",
    notes: "test-notes",
    probability: 100,
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "opportunities",
      id: TEST_IDS.opportunityId,
      attributes: MOCK_OPPORTUNITY,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "opportunities",
        id: TEST_IDS.opportunityId,
        attributes: MOCK_OPPORTUNITY,
      },
    ],
    meta: {
      total: 1,
    },
  };

  beforeEach(async () => {
    const mockRepository = {
      find: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      findByRelated: vi.fn(),
      addToRelationship: vi.fn(),
      removeFromRelationship: vi.fn(),
      getNextNumber: vi.fn(),
      findManyByPipeline: vi.fn(),
      findCloseState: vi.fn().mockResolvedValue(null),
      getNextPositionInStage: vi.fn().mockResolvedValue(1),
      getCurrentPosition: vi.fn(),
      shiftPositionsInStage: vi.fn().mockResolvedValue(undefined),
      backfillPositionsInStage: vi.fn().mockResolvedValue(undefined),
    };

    accountRepository = { findById: vi.fn() };
    pipelineStageRepository = { findKind: vi.fn().mockResolvedValue(null) };

    const mockJsonApiService = {
      buildSingle: vi.fn(),
      buildList: vi.fn(),
    };

    const mockClsService = {
      get: vi.fn(),
      set: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OpportunityService,
        { provide: OPPORTUNITY_DESCRIPTOR, useValue: OpportunityDescriptor },
        { provide: CRM_CONFIG, useValue: {} },
        { provide: AccountRepository, useValue: accountRepository },
        { provide: PipelineStageRepository, useValue: pipelineStageRepository },
        {
          provide: OpportunityRepository,
          useValue: mockRepository,
        },
        {
          provide: JsonApiService,
          useValue: mockJsonApiService,
        },
        {
          provide: ClsService,
          useValue: mockClsService,
        },
        {
          provide: AuditService,
          useValue: {
            logCreate: vi.fn(),
            logRead: vi.fn(),
            logUpdate: vi.fn(),
            logDelete: vi.fn(),
            findByEntity: vi.fn(),
            findByUser: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<OpportunityService>(OpportunityService);
    repository = module.get<OpportunityRepository>(OpportunityRepository) as Mocked<OpportunityRepository>;
    jsonApiService = module.get<JsonApiService>(JsonApiService) as Mocked<JsonApiService>;
    clsService = module.get<ClsService>(ClsService) as Mocked<ClsService>;

    // Default CLS context
    clsService.get.mockImplementation((key: string) => {
      if (key === "userId") return TEST_IDS.userId;
      if (key === "companyId") return TEST_IDS.companyId;
      return undefined;
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("find", () => {
    it("should return a list of opportunity entities", async () => {
      repository.find.mockResolvedValue({
        data: [MOCK_OPPORTUNITY],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.find({ query: {} });

      expect(repository.find).toHaveBeenCalled();
      expect(jsonApiService.buildList).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to repository", async () => {
      repository.find.mockResolvedValue({ data: [], meta: { total: 0 } } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      await service.find({ query: {}, term: "search-term" });

      expect(repository.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass orderBy to repository", async () => {
      repository.find.mockResolvedValue({ data: [], meta: { total: 0 } } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      await service.find({ query: {}, orderBy: "createdAt" });

      expect(repository.find).toHaveBeenCalledWith(expect.objectContaining({ orderBy: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single opportunity entity", async () => {
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.findById({ id: TEST_IDS.opportunityId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.opportunityId });
      expect(jsonApiService.buildSingle).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });

    it("should throw NotFoundException when entity not found", async () => {
      repository.findById.mockResolvedValue(null);
      jsonApiService.buildSingle.mockImplementation(() => {
        throw new NotFoundException();
      });

      await expect(service.findById({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
    });
  });

  describe("create", () => {
    it("should create a new opportunity entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.create({
        id: TEST_IDS.opportunityId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.opportunityId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          attributes: {},
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing opportunity entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.put({
        id: TEST_IDS.opportunityId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.opportunityId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          attributes: {},
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing opportunity entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patch({
        id: TEST_IDS.opportunityId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.opportunityId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing opportunity entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_OPPORTUNITY,
        company: { id: TEST_IDS.companyId },
      } as any);
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.opportunityId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.opportunityId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.opportunityId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_OPPORTUNITY,
        company: { id: "different-company-id" },
      } as any);

      await expect(service.delete({ id: TEST_IDS.opportunityId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("getNextOpportunityNumber", () => {
    it("reads the account through AccountRepository.findById and numbers from its name", async () => {
      accountRepository.findById.mockResolvedValue({ id: "a1", name: "Acme Ltd" });
      repository.getNextNumber.mockResolvedValue("OPP-ACMEL-2026-0001");

      const result = await service.getNextOpportunityNumber("a1");

      expect(accountRepository.findById).toHaveBeenCalledWith({ id: "a1" });
      expect(repository.getNextNumber).toHaveBeenCalledWith("Acme Ltd");
      expect(result).toBe("OPP-ACMEL-2026-0001");
    });
  });

  describe("findManyByPipeline", () => {
    it("lists every opportunity of the pipeline, with no paginator", async () => {
      repository.findManyByPipeline.mockResolvedValue([MOCK_OPPORTUNITY as any]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findManyByPipeline({ pipelineId: "pipe-1" });

      expect(repository.findManyByPipeline).toHaveBeenCalledWith({ pipelineId: "pipe-1" });
      expect(jsonApiService.buildList).toHaveBeenCalledWith(OpportunityDescriptor.model, [MOCK_OPPORTUNITY]);
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByRelated - account", () => {
    it("should find opportunity entities by account ID", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [MOCK_OPPORTUNITY],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.account,
        id: TEST_IDS.accountId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: OpportunityDescriptor.relationshipKeys.account,
          id: TEST_IDS.accountId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no opportunity entities found", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [],
        meta: { total: 0 },
      } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      const result = await service.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.account,
        id: TEST_IDS.accountId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - person", () => {
    it("should find opportunity entities by person ID", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [MOCK_OPPORTUNITY],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.person,
        id: TEST_IDS.personId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: OpportunityDescriptor.relationshipKeys.person,
          id: TEST_IDS.personId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no opportunity entities found", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [],
        meta: { total: 0 },
      } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      const result = await service.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.person,
        id: TEST_IDS.personId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - pipelineStage", () => {
    it("should find opportunity entities by pipelineStage ID", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [MOCK_OPPORTUNITY],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.pipelineStage,
        id: TEST_IDS.pipelineStageId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: OpportunityDescriptor.relationshipKeys.pipelineStage,
          id: TEST_IDS.pipelineStageId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no opportunity entities found", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [],
        meta: { total: 0 },
      } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      const result = await service.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.pipelineStage,
        id: TEST_IDS.pipelineStageId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("addToRelationshipFromDTO - person", () => {
    it("should add person items to opportunity", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.opportunityId,
        relationship: OpportunityDescriptor.relationshipKeys.person,
        data: [{ id: TEST_IDS.personId, type: "person" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.opportunityId,
          relationship: OpportunityDescriptor.relationshipKeys.person,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - person", () => {
    it("should remove person items from opportunity", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.opportunityId,
        relationship: OpportunityDescriptor.relationshipKeys.person,
        data: [{ id: TEST_IDS.personId, type: "person" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.opportunityId,
          relationship: OpportunityDescriptor.relationshipKeys.person,
          itemIds: [TEST_IDS.personId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("closed date (spec §4.2, C20)", () => {
    const WON = "stage-won-0001";
    const LOST = "stage-lost-0001";
    const OPEN = "stage-open-0001";
    const KINDS: Record<string, "won" | "lost" | "open"> = { [WON]: "won", [LOST]: "lost", [OPEN]: "open" };

    const stageRelationship = (id: string, position?: number) => ({
      pipelinestage: {
        data: { type: "pipeline-stages", id, ...(position !== undefined ? { meta: { position } } : {}) },
      },
    });

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-19T23:30:00Z"));
      pipelineStageRepository.findKind.mockImplementation(async ({ id }: { id: string }) => KINDS[id] ?? null);
      repository.create.mockResolvedValue(undefined);
      repository.put.mockResolvedValue(undefined);
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_OPPORTUNITY as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("createFromDTO into a won stage sets closed_date to the UTC date", async () => {
      await service.createFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          attributes: { name: "n" },
          relationships: stageRelationship(WON),
        },
      });

      expect(repository.findCloseState).not.toHaveBeenCalled();
      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ closed_date: "2026-12-19" }));
    });

    it("createFromDTO into an open stage drops the closed_date the DTO sends", async () => {
      await service.createFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          attributes: { name: "n", closed_date: "2026-01-05" },
          relationships: stageRelationship(OPEN),
        },
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ closed_date: null }));
    });

    it("putFromDTO of a won opportunity in the same stage, without closed_date, keeps the stored date", async () => {
      repository.findCloseState.mockResolvedValue({
        stageId: WON,
        kind: "won",
        closedDate: "2026-02-01",
        updatedAtDate: "2025-11-03",
      });

      await service.putFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          attributes: { name: "n" },
          relationships: stageRelationship(WON),
        },
      });

      expect(repository.findCloseState).toHaveBeenCalledWith({ id: TEST_IDS.opportunityId });
      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ closed_date: "2026-02-01" }));
    });

    it("putFromDTO of a won opportunity with no stored date fills it from updatedAt", async () => {
      repository.findCloseState.mockResolvedValue({
        stageId: WON,
        kind: "won",
        closedDate: null,
        updatedAtDate: "2025-11-03",
      });

      await service.putFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          attributes: { name: "n" },
          relationships: stageRelationship(WON),
        },
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ closed_date: "2025-11-03" }));
    });

    it("patchFromDTO cross-stage open → lost with a position sets closed_date to the UTC date", async () => {
      repository.getCurrentPosition.mockResolvedValue({ stageId: OPEN, position: 2 });
      repository.findCloseState.mockResolvedValue({
        stageId: OPEN,
        kind: "open",
        closedDate: null,
        updatedAtDate: "2025-11-03",
      });

      await service.patchFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          relationships: stageRelationship(LOST, 1),
        },
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ closed_date: "2026-12-19" }));
    });

    it("patchFromDTO same-stage reorder writes no closed_date", async () => {
      repository.getCurrentPosition.mockResolvedValue({ stageId: WON, position: 3 });
      repository.findCloseState.mockResolvedValue({
        stageId: WON,
        kind: "won",
        closedDate: null,
        updatedAtDate: "2025-11-03",
      });

      await service.patchFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          attributes: { closed_date: "2026-03-01" },
          relationships: stageRelationship(WON, 1),
        },
      });

      expect(repository.patch).toHaveBeenCalledTimes(1);
      expect(repository.patch.mock.calls[0][0]).not.toHaveProperty("closed_date");
    });

    it("patchFromDTO without position or stage on a closed opportunity with no stored date fills it from updatedAt", async () => {
      repository.findCloseState.mockResolvedValue({
        stageId: LOST,
        kind: "lost",
        closedDate: null,
        updatedAtDate: "2025-11-03",
      });

      await service.patchFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          attributes: { name: "renamed" },
        },
      });

      expect(repository.patch).toHaveBeenCalledWith(
        expect.objectContaining({ name: "renamed", closed_date: "2025-11-03" }),
      );
    });

    it("patchFromDTO without position moving to an open stage clears closed_date", async () => {
      repository.findCloseState.mockResolvedValue({
        stageId: WON,
        kind: "won",
        closedDate: "2026-02-01",
        updatedAtDate: "2025-11-03",
      });

      await service.patchFromDTO({
        data: {
          id: TEST_IDS.opportunityId,
          type: "opportunities",
          relationships: stageRelationship(OPEN),
        },
      });

      expect(repository.patch).toHaveBeenCalledWith(
        expect.objectContaining({ pipelineStage: OPEN, closed_date: null }),
      );
    });
  });
});
