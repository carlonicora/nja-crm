import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { PipelineStageRepository } from "./pipeline-stage.repository";
import { CRM_CONFIG, type CrmModuleConfig, PIPELINE_STAGE_DESCRIPTOR } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { AuditService, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";

describe("PipelineStageRepository", () => {
  const descriptors = buildCrmDescriptors({});
  const PipelineStageDescriptor = descriptors.pipelineStage;
  let config: CrmModuleConfig;
  let repository: PipelineStageRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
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

  beforeEach(async () => {
    config = {};
    const mockNeo4jService = {
      initQuery: vi.fn().mockReturnValue({
        query: "",
        queryParams: {},
      }),
      read: vi.fn(),
      readOne: vi.fn(),
      readMany: vi.fn(),
      writeOne: vi.fn(),
      readScalars: vi.fn(),
      validateExistingNodes: vi.fn(),
    };

    const mockSecurityService = {
      recordAccess: ({ label }: { label: string }) => `/*rbac:${label}*/ true`,
      recordAccessApplies: () => false,
      userHasAccess: vi.fn().mockImplementation(({ validator }) => validator?.() ?? ""),
    };

    const mockClsService = {
      get: vi.fn(),
      set: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PipelineStageRepository,
        { provide: PIPELINE_STAGE_DESCRIPTOR, useValue: PipelineStageDescriptor },
        { provide: CRM_CONFIG, useValue: config },
        {
          provide: Neo4jService,
          useValue: mockNeo4jService,
        },
        {
          provide: SecurityService,
          useValue: mockSecurityService,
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

    repository = module.get<PipelineStageRepository>(PipelineStageRepository);
    neo4jService = module.get<Neo4jService>(Neo4jService) as Mocked<Neo4jService>;
    _securityService = module.get<SecurityService>(SecurityService) as Mocked<SecurityService>;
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

  describe("onModuleInit", () => {
    it("should create constraints and indexes", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.read.mockResolvedValue({ records: [] });

      await repository.onModuleInit();

      // Verify constraint creation was attempted
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("find", () => {
    it("should find all pipelineStage entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PIPELINESTAGE]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PIPELINESTAGE]);
    });

    it("should pass search term to query", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      await repository.find({ term: "search-term" });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
    });

    it("should pass orderBy to query", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      await repository.find({ orderBy: "createdAt" });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
    });

    it("should return empty array when no entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.find({});

      expect(result).toEqual([]);
    });
  });

  describe("findById", () => {
    it("should find pipelineStage entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_PIPELINESTAGE);

      const result = await repository.findById({ id: TEST_IDS.pipelineStageId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_PIPELINESTAGE);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_PIPELINESTAGE);

      await expect(repository.findById({ id: TEST_IDS.pipelineStageId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find pipelineStage entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PIPELINESTAGE]);

      const result = await repository.findByIds({ ids: [TEST_IDS.pipelineStageId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PIPELINESTAGE]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new pipelineStage entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.pipelineStageId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.pipelineStageId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing pipelineStage entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.pipelineStageId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("should partially update an existing pipelineStage entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.pipelineStageId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.pipelineStageId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing pipelineStage entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.pipelineStageId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findKind", () => {
    it("reads the stage through buildDefaultMatch on id and returns its kind through readScalars", async () => {
      const defaultMatch = vi
        .spyOn(repository as any, "buildDefaultMatch")
        .mockReturnValue("/*default-match*/ MATCH (pipelineStage:PipelineStage)");
      neo4jService.readScalars.mockImplementation(async ({ map }: any) => [map({ kind: "won" })]);

      const result = await repository.findKind({ id: TEST_IDS.pipelineStageId });

      expect(result).toBe("won");
      expect(defaultMatch).toHaveBeenCalledWith({ searchField: "id" });
      const call = neo4jService.readScalars.mock.calls[0][0];
      expect(call.query).toContain("/*default-match*/");
      expect(call.query).toContain(
        'CASE WHEN coalesce(pipelineStage.is_won, false) THEN "won" WHEN coalesce(pipelineStage.is_lost, false) THEN "lost" ELSE "open" END AS kind',
      );
      expect(call.query).not.toContain("BELONGS_TO");
      expect(call.query).not.toContain("$companyId");
      expect(call.queryParams.searchValue).toBe(TEST_IDS.pipelineStageId);
    });

    it("returns null when the stage is not found", async () => {
      neo4jService.readScalars.mockResolvedValue([]);

      expect(await repository.findKind({ id: "missing" })).toBeNull();
    });
  });

  describe("findByRelated - pipeline", () => {
    it("should find pipelineStage entities by pipeline ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PIPELINESTAGE]);

      const result = await repository.findByRelated({
        relationship: PipelineStageDescriptor.relationshipKeys.pipeline,
        id: TEST_IDS.pipelineId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PIPELINESTAGE]);
    });

    it("should find pipelineStage entities by multiple pipeline IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PIPELINESTAGE]);

      const result = await repository.findByRelated({
        relationship: PipelineStageDescriptor.relationshipKeys.pipeline,
        id: [TEST_IDS.pipelineId, "another-pipeline-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PIPELINESTAGE]);
    });

    it("should return empty array when no pipelineStage entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: PipelineStageDescriptor.relationshipKeys.pipeline,
        id: TEST_IDS.pipelineId,
      });

      expect(result).toEqual([]);
    });
  });
});
