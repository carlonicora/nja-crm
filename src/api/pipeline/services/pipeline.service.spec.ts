import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { NotFoundException, ForbiddenException } from "@nestjs/common";
import { PipelineService } from "./pipeline.service";
import { PipelineRepository } from "../repositories/pipeline.repository";
import { CRM_CONFIG, PIPELINE_DESCRIPTOR } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { AuditService, JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";

describe("PipelineService", () => {
  const descriptors = buildCrmDescriptors({});
  const PipelineDescriptor = descriptors.pipeline;
  let service: PipelineService;
  let repository: Mocked<PipelineRepository>;
  let jsonApiService: Mocked<JsonApiService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    pipelineId: "pipeline-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_PIPELINE = {
    id: TEST_IDS.pipelineId,
    name: "test-name",
    currency: "test-currency",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "pipelines",
      id: TEST_IDS.pipelineId,
      attributes: MOCK_PIPELINE,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "pipelines",
        id: TEST_IDS.pipelineId,
        attributes: MOCK_PIPELINE,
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
        PipelineService,
        { provide: PIPELINE_DESCRIPTOR, useValue: PipelineDescriptor },
        { provide: CRM_CONFIG, useValue: {} },
        {
          provide: PipelineRepository,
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

    service = module.get<PipelineService>(PipelineService);
    repository = module.get<PipelineRepository>(PipelineRepository) as Mocked<PipelineRepository>;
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
    it("should return a list of pipeline entities", async () => {
      repository.find.mockResolvedValue({
        data: [MOCK_PIPELINE],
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
    it("should return a single pipeline entity", async () => {
      repository.findById.mockResolvedValue(MOCK_PIPELINE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.findById({ id: TEST_IDS.pipelineId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.pipelineId });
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
    it("should create a new pipeline entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.create({
        id: TEST_IDS.pipelineId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.pipelineId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.pipelineId,
          type: "pipelines",
          attributes: {},
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing pipeline entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.put({
        id: TEST_IDS.pipelineId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.pipelineId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.pipelineId,
          type: "pipelines",
          attributes: {},
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing pipeline entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patch({
        id: TEST_IDS.pipelineId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.pipelineId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PIPELINE as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.pipelineId,
          type: "pipelines",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing pipeline entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_PIPELINE,
        company: { id: TEST_IDS.companyId },
      } as any);
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.pipelineId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.pipelineId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.pipelineId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_PIPELINE,
        company: { id: "different-company-id" },
      } as any);

      await expect(service.delete({ id: TEST_IDS.pipelineId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });
});
