import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { listRoutesOrderByFallback } from "../../__tests__/list-routes.helper";
import { Test, TestingModule } from "@nestjs/testing";
import { BadRequestException, PreconditionFailedException } from "@nestjs/common";
import { buildOpportunityController } from "./opportunity.controller";
import { buildOpportunityDtos } from "../dtos/opportunity.dtos";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { OpportunityService } from "../services/opportunity.service";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

describe("OpportunityController", () => {
  const descriptors = buildCrmDescriptors({});
  const OpportunityDescriptor = descriptors.opportunity;
  const OpportunityController = buildOpportunityController({}, descriptors, buildOpportunityDtos({}));
  let controller: any;
  let opportunityService: Mocked<OpportunityService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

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

  const MOCK_POST_DTO = {
    data: {
      type: "opportunities",
      attributes: {
        name: "test-name",
      },
      relationships: {
        account: {
          data: { id: TEST_IDS.accountId, type: "accounts" },
        },
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "opportunities",
      id: TEST_IDS.opportunityId,
      attributes: {
        name: "test-name",
        value: 100,
        currency: "test-currency",
        expected_close_date: "2024-01-01",
        closed_date: "2024-01-01",
        source: "test-source",
        notes: "test-notes",
        probability: 100,
      },
    },
  };

  const mockRequest = {
    user: { id: TEST_IDS.userId, companyId: TEST_IDS.companyId },
  } as unknown as AuthenticatedRequest;

  const mockReply = {
    send: vi.fn(),
  } as unknown as FastifyReply;

  beforeEach(async () => {
    const mockOpportunityService = {
      find: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      restrictWrites: vi.fn(async (data) => data),
      createFromDTO: vi.fn(),
      put: vi.fn(),
      putFromDTO: vi.fn(),
      patch: vi.fn(),
      patchFromDTO: vi.fn(),
      delete: vi.fn(),
      findByRelated: vi.fn(),
      addToRelationshipFromDTO: vi.fn(),
      removeFromRelationshipFromDTO: vi.fn(),
      getNextOpportunityNumber: vi.fn().mockResolvedValue("OPP-TEST-2026-0001" as any),
    };

    const mockCacheService = {
      invalidateByType: vi.fn(),
      invalidateByElement: vi.fn(),
    };

    const mockAuditService = {
      logCreate: vi.fn(),
      logRead: vi.fn(),
      logUpdate: vi.fn(),
      logDelete: vi.fn(),
      findByEntity: vi.fn(),
      findByUser: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OpportunityController],
      providers: [
        {
          provide: OpportunityService,
          useValue: mockOpportunityService,
        },
        {
          provide: CacheService,
          useValue: mockCacheService,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(OpportunityController);
    opportunityService = module.get<OpportunityService>(OpportunityService) as Mocked<OpportunityService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("list routes", () => {
    it("read sort and, for old callers, orderBy on every list route", () => {
      const routes = listRoutesOrderByFallback(OpportunityController);
      expect(Object.keys(routes)).toHaveLength(4);
      expect(Object.values(routes).every(Boolean)).toBe(true);
    });
  });

  describe("findAll", () => {
    it("should return a list of opportunity entities", async () => {
      opportunityService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(opportunityService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      opportunityService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(opportunityService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      opportunityService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(opportunityService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });

    it("accepts the legacy orderBy as a fallback and forwards it to the service", async () => {
      opportunityService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined, "name DESC");

      expect(opportunityService.find).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: "name DESC", sort: undefined }),
      );
    });

    it("forwards both sort and orderBy, so the service uses sort and ignores orderBy", async () => {
      opportunityService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "-name", "name DESC");

      expect(opportunityService.find).toHaveBeenCalledWith(
        expect.objectContaining({ sort: "-name", orderBy: "name DESC" }),
      );
    });
  });

  describe("findById", () => {
    it("should return a single opportunity entity", async () => {
      opportunityService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { opportunityId: TEST_IDS.opportunityId },
      } as unknown as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.opportunityId);

      expect(opportunityService.findById).toHaveBeenCalledWith({ id: TEST_IDS.opportunityId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new opportunity entity", async () => {
      opportunityService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(opportunityService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("opportunities");
    });

    it("names the opportunity from its account's next number", async () => {
      opportunityService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const body = structuredClone(MOCK_POST_DTO) as any;

      await controller.create(mockReply, body);

      expect(opportunityService.getNextOpportunityNumber).toHaveBeenCalledWith(TEST_IDS.accountId);
      expect(opportunityService.createFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ attributes: { name: "OPP-TEST-2026-0001" } }),
        }),
      );
    });

    it("refuses a body without one account", async () => {
      const body = { data: { ...MOCK_POST_DTO.data, relationships: {} } } as any;

      await expect(controller.create(mockReply, body)).rejects.toBeInstanceOf(BadRequestException);
      expect(opportunityService.createFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("update", () => {
    it("should update an existing opportunity entity", async () => {
      opportunityService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { opportunityId: TEST_IDS.opportunityId },
      } as unknown as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(opportunityService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("opportunities", TEST_IDS.opportunityId);
    });

    it("should throw PreconditionFailedException when ID in URL does not match ID in body", async () => {
      const invalidDTO = {
        data: {
          ...MOCK_PUT_DTO.data,
          id: "different-id",
        },
      };
      const requestWithParams = {
        ...mockRequest,
        params: { opportunityId: TEST_IDS.opportunityId },
      } as unknown as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(opportunityService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing opportunity entity", async () => {
      opportunityService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { opportunityId: TEST_IDS.opportunityId },
      } as unknown as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.opportunityId);

      expect(opportunityService.delete).toHaveBeenCalledWith({ id: TEST_IDS.opportunityId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("opportunities", TEST_IDS.opportunityId);
    });
  });

  describe("findByAccount", () => {
    it("should find opportunity entities by account", async () => {
      opportunityService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByAccount(mockReply, TEST_IDS.accountId, {}, undefined, undefined, undefined);

      expect(opportunityService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: OpportunityDescriptor.relationshipKeys.account,
          id: TEST_IDS.accountId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByPerson", () => {
    it("should find opportunity entities by person", async () => {
      opportunityService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByPerson(mockReply, TEST_IDS.personId, {}, undefined, undefined, undefined);

      expect(opportunityService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: OpportunityDescriptor.relationshipKeys.person,
          id: TEST_IDS.personId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByPipeline", () => {
    it("sends the whole board of the pipeline", async () => {
      (opportunityService as any).findManyByPipeline = vi.fn().mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByPipeline(mockReply, "pipeline-1");

      expect((opportunityService as any).findManyByPipeline).toHaveBeenCalledWith({ pipelineId: "pipeline-1" });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByPipelineStage", () => {
    it("should find opportunity entities by pipelineStage", async () => {
      opportunityService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByPipelineStage(mockReply, TEST_IDS.pipelineStageId, {}, undefined, undefined, undefined);

      expect(opportunityService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: OpportunityDescriptor.relationshipKeys.pipelineStage,
          id: TEST_IDS.pipelineStageId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("addPersons", () => {
    it("should add person items to opportunity", async () => {
      opportunityService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.addPersons(
        { ...mockRequest, params: { opportunityId: TEST_IDS.opportunityId } } as any,
        mockReply,
        TEST_IDS.opportunityId,
        {
          data: [{ id: TEST_IDS.personId, type: "person" }],
        },
      );

      expect(opportunityService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.opportunityId,
          relationship: OpportunityDescriptor.relationshipKeys.person,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removePersons", () => {
    it("should remove person items from opportunity", async () => {
      opportunityService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.removePersons(
        { ...mockRequest, params: { opportunityId: TEST_IDS.opportunityId } } as any,
        mockReply,
        TEST_IDS.opportunityId,
        {
          data: [{ id: TEST_IDS.personId, type: "person" }],
        },
      );

      expect(opportunityService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.opportunityId,
          relationship: OpportunityDescriptor.relationshipKeys.person,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addPerson (single)", () => {
    it("should add single person to opportunity", async () => {
      opportunityService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.addPerson(
        { ...mockRequest, params: { opportunityId: TEST_IDS.opportunityId } } as any,
        mockReply,
        TEST_IDS.opportunityId,
        TEST_IDS.personId,
        { data: {} },
      );

      expect(opportunityService.addToRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removePerson (single)", () => {
    it("should remove single person from opportunity", async () => {
      opportunityService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.removePerson(
        { ...mockRequest, params: { opportunityId: TEST_IDS.opportunityId } } as any,
        mockReply,
        TEST_IDS.opportunityId,
        TEST_IDS.personId,
      );

      expect(opportunityService.removeFromRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalled();
    });
  });
});
