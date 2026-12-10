import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { NotFoundException, ForbiddenException } from "@nestjs/common";
import { PipelineStageService } from "./pipeline-stage.service";
import { PipelineStageRepository } from "../repositories/pipeline-stage.repository";
import { CRM_CONFIG, PIPELINE_STAGE_DESCRIPTOR } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { AuditService, JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";

describe("PipelineStageService", () => {
  const descriptors = buildCrmDescriptors({});
  const PipelineStageDescriptor = descriptors.pipelineStage;
  let service: PipelineStageService;
  let repository: Mocked<PipelineStageRepository>;
  let jsonApiService: Mocked<JsonApiService>;
  let clsService: Mocked<ClsService>;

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
    };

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
        PipelineStageService,
        { provide: PIPELINE_STAGE_DESCRIPTOR, useValue: PipelineStageDescriptor },
        { provide: CRM_CONFIG, useValue: {} },
        {
          provide: PipelineStageRepository,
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

    service = module.get<PipelineStageService>(PipelineStageService);
    repository = module.get<PipelineStageRepository>(PipelineStageRepository) as Mocked<PipelineStageRepository>;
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
    it("should return a list of pipelineStage entities", async () => {
      repository.find.mockResolvedValue({
        data: [MOCK_PIPELINESTAGE],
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
    it("should return a single pipelineStage entity", async () => {
      repository.findById.mockResolvedValue(MOCK_PIPELINESTAGE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.findById({ id: TEST_IDS.pipelineStageId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.pipelineStageId });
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
    it("should create a new pipelineStage entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINESTAGE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.create({
        id: TEST_IDS.pipelineStageId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.pipelineStageId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINESTAGE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.pipelineStageId,
          type: "pipeline-stages",
          attributes: {},
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing pipelineStage entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINESTAGE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.put({
        id: TEST_IDS.pipelineStageId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.pipelineStageId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINESTAGE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.pipelineStageId,
          type: "pipeline-stages",
          attributes: {},
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing pipelineStage entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINESTAGE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patch({
        id: TEST_IDS.pipelineStageId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.pipelineStageId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINESTAGE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.pipelineStageId,
          type: "pipeline-stages",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing pipelineStage entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_PIPELINESTAGE,
        company: { id: TEST_IDS.companyId },
      } as any);
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.pipelineStageId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.pipelineStageId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.pipelineStageId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_PIPELINESTAGE,
        company: { id: "different-company-id" },
      } as any);

      await expect(service.delete({ id: TEST_IDS.pipelineStageId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("findByRelated - pipeline", () => {
    it("should find pipelineStage entities by pipeline ID", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [MOCK_PIPELINESTAGE],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findByRelated({
        relationship: PipelineStageDescriptor.relationshipKeys.pipeline,
        id: TEST_IDS.pipelineId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: PipelineStageDescriptor.relationshipKeys.pipeline,
          id: TEST_IDS.pipelineId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no pipelineStage entities found", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [],
        meta: { total: 0 },
      } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      const result = await service.findByRelated({
        relationship: PipelineStageDescriptor.relationshipKeys.pipeline,
        id: TEST_IDS.pipelineId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });
});
