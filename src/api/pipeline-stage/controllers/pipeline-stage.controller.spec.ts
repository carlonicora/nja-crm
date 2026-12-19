import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { listRoutesOrderByFallback } from "../../__tests__/list-routes.helper";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildPipelineStageController } from "./pipeline-stage.controller";
import { buildPipelineStageDtos } from "../dtos/pipeline-stage.dtos";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { PipelineStageService } from "../services/pipeline-stage.service";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

describe("PipelineStageController", () => {
  const descriptors = buildCrmDescriptors({});
  const PipelineStageDescriptor = descriptors.pipelineStage;
  const PipelineStageController = buildPipelineStageController({}, descriptors, buildPipelineStageDtos({}));
  let controller: any;
  let pipelineStageService: Mocked<PipelineStageService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

  const TEST_IDS = {
    pipelineStageId: "pipeline-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    pipelineId: "pipeline-0001-4000-a000-0000000000001",
  };

  const MOCK_PIPELINESTAGE = {
    id: TEST_IDS.pipelineStageId,
    name: "test-name",
    percentage: 100,
    is_won: true,
    is_lost: true,
    color: "test-color",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "pipeline-stages",
      id: TEST_IDS.pipelineStageId,
      attributes: MOCK_PIPELINESTAGE,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "pipeline-stages",
        id: TEST_IDS.pipelineStageId,
        attributes: MOCK_PIPELINESTAGE,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "pipeline-stages",
      attributes: {
        name: "test-name",
        percentage: 100,
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "pipeline-stages",
      id: TEST_IDS.pipelineStageId,
      attributes: {
        name: "test-name",
        percentage: 100,
        is_won: true,
        is_lost: true,
        color: "test-color",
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
    const mockPipelineStageService = {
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
      controllers: [PipelineStageController],
      providers: [
        {
          provide: PipelineStageService,
          useValue: mockPipelineStageService,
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

    controller = module.get(PipelineStageController);
    pipelineStageService = module.get<PipelineStageService>(PipelineStageService) as Mocked<PipelineStageService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("list routes", () => {
    it("read sort and, for old callers, orderBy on every list route", () => {
      const routes = listRoutesOrderByFallback(PipelineStageController);
      expect(Object.keys(routes)).toHaveLength(2);
      expect(Object.values(routes).every(Boolean)).toBe(true);
    });
  });

  describe("findAll", () => {
    it("should return a list of pipelineStage entities", async () => {
      pipelineStageService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(pipelineStageService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      pipelineStageService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(pipelineStageService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      pipelineStageService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(pipelineStageService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });

    it("accepts the legacy orderBy as a fallback and forwards it to the service", async () => {
      pipelineStageService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined, "name DESC");

      expect(pipelineStageService.find).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: "name DESC", sort: undefined }),
      );
    });

    it("forwards both sort and orderBy, so the service uses sort and ignores orderBy", async () => {
      pipelineStageService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "-name", "name DESC");

      expect(pipelineStageService.find).toHaveBeenCalledWith(
        expect.objectContaining({ sort: "-name", orderBy: "name DESC" }),
      );
    });
  });

  describe("findById", () => {
    it("should return a single pipelineStage entity", async () => {
      pipelineStageService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { pipelineStageId: TEST_IDS.pipelineStageId },
      } as unknown as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.pipelineStageId);

      expect(pipelineStageService.findById).toHaveBeenCalledWith({ id: TEST_IDS.pipelineStageId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new pipelineStage entity", async () => {
      pipelineStageService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(pipelineStageService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("pipeline-stages");
    });
  });

  describe("update", () => {
    it("should update an existing pipelineStage entity", async () => {
      pipelineStageService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { pipelineStageId: TEST_IDS.pipelineStageId },
      } as unknown as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(pipelineStageService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("pipeline-stages", TEST_IDS.pipelineStageId);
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
        params: { pipelineStageId: TEST_IDS.pipelineStageId },
      } as unknown as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(pipelineStageService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing pipelineStage entity", async () => {
      pipelineStageService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { pipelineStageId: TEST_IDS.pipelineStageId },
      } as unknown as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.pipelineStageId);

      expect(pipelineStageService.delete).toHaveBeenCalledWith({ id: TEST_IDS.pipelineStageId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("pipeline-stages", TEST_IDS.pipelineStageId);
    });
  });

  describe("findByPipeline", () => {
    it("should find pipelineStage entities by pipeline", async () => {
      pipelineStageService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByPipeline(mockReply, TEST_IDS.pipelineId, {}, undefined, undefined, undefined);

      expect(pipelineStageService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: PipelineStageDescriptor.relationshipKeys.pipeline,
          id: TEST_IDS.pipelineId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });
});
