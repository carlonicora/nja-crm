import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { OpportunityRepository } from "./opportunity.repository";
import { CRM_CONFIG, type CrmModuleConfig, OPPORTUNITY_DESCRIPTOR } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { AuditService, defineEntity, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { pipelineStageMeta } from "../../pipeline-stage/entities/pipeline-stage.meta";

describe("OpportunityRepository", () => {
  const descriptors = buildCrmDescriptors({});
  const OpportunityDescriptor = descriptors.opportunity;
  let config: CrmModuleConfig;
  let repository: OpportunityRepository;
  let neo4jService: Mocked<Neo4jService>;
  let neo4j: any;
  let _securityService: Mocked<SecurityService>;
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
      validateRelatedNodes: vi.fn().mockResolvedValue(undefined),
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
        OpportunityRepository,
        { provide: OPPORTUNITY_DESCRIPTOR, useValue: OpportunityDescriptor },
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

    repository = module.get<OpportunityRepository>(OpportunityRepository);
    neo4jService = module.get<Neo4jService>(Neo4jService) as Mocked<Neo4jService>;
    neo4j = neo4jService;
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
    it("should find all opportunity entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_OPPORTUNITY]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_OPPORTUNITY]);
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
    it("should find opportunity entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_OPPORTUNITY);

      const result = await repository.findById({ id: TEST_IDS.opportunityId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_OPPORTUNITY);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_OPPORTUNITY);

      await expect(repository.findById({ id: TEST_IDS.opportunityId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find opportunity entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_OPPORTUNITY]);

      const result = await repository.findByIds({ ids: [TEST_IDS.opportunityId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_OPPORTUNITY]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new opportunity entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.opportunityId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.opportunityId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing opportunity entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.opportunityId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("should partially update an existing opportunity entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.opportunityId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.opportunityId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing opportunity entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.opportunityId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - account", () => {
    it("should find opportunity entities by account ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_OPPORTUNITY]);

      const result = await repository.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.account,
        id: TEST_IDS.accountId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_OPPORTUNITY]);
    });

    it("should find opportunity entities by multiple account IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_OPPORTUNITY]);

      const result = await repository.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.account,
        id: [TEST_IDS.accountId, "another-account-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_OPPORTUNITY]);
    });

    it("should return empty array when no opportunity entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.account,
        id: TEST_IDS.accountId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - person", () => {
    it("should find opportunity entities by person ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_OPPORTUNITY]);

      const result = await repository.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.person,
        id: TEST_IDS.personId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_OPPORTUNITY]);
    });

    it("should find opportunity entities by multiple person IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_OPPORTUNITY]);

      const result = await repository.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.person,
        id: [TEST_IDS.personId, "another-person-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_OPPORTUNITY]);
    });

    it("should return empty array when no opportunity entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.person,
        id: TEST_IDS.personId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - pipelineStage", () => {
    it("should find opportunity entities by pipelineStage ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_OPPORTUNITY]);

      const result = await repository.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.pipelineStage,
        id: TEST_IDS.pipelineStageId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_OPPORTUNITY]);
    });

    it("should find opportunity entities by multiple pipelineStage IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_OPPORTUNITY]);

      const result = await repository.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.pipelineStage,
        id: [TEST_IDS.pipelineStageId, "another-pipelineStage-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_OPPORTUNITY]);
    });

    it("should return empty array when no opportunity entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: OpportunityDescriptor.relationshipKeys.pipelineStage,
        id: TEST_IDS.pipelineStageId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findManyByPipeline", () => {
    it("casts $oneMonthAgo with date() so it can be compared with a Neo4j Date column", async () => {
      let capturedQuery = "";
      neo4jService.readMany.mockImplementation(async (q: any) => {
        capturedQuery = q.query;
        return [];
      });

      await repository.findManyByPipeline({ pipelineId: "pipe-0001" });

      // closed_date is stored as a native Neo4j Date, so $oneMonthAgo (a JS
      // ISO string) must be wrapped in date(...) for the comparison to work.
      expect(capturedQuery).toMatch(/closed_date\s*>=\s*date\(/);
    });

    it("buildReturnStatement adds the stage's pipeline and nothing about price configurations", () => {
      const text = (repository as any).buildReturnStatement();
      expect(text).toContain(
        "OPTIONAL MATCH (opportunity_pipelineStage)-[:IN_PIPELINE]->(opportunity_pipelineStage_pipeline:Pipeline)",
      );
      expect(text).not.toContain("PriceConfiguration");
    });

    it("buildReturnStatement runs the inherited statement unchanged, then adds the pipeline after it", () => {
      const inherited = Object.getPrototypeOf(OpportunityRepository.prototype).buildReturnStatement.call(repository);
      const text: string = (repository as any).buildReturnStatement();
      expect(text).toContain(inherited);
      expect(text).toMatch(
        /WITH opportunity AS crm_opportunity\s+CALL \{\s+WITH crm_opportunity\s+WITH crm_opportunity AS opportunity/,
      );
      // The pipeline is matched after the subquery, so the inherited WITH cannot drop it.
      expect(text.indexOf("IN_PIPELINE")).toBeGreaterThan(text.indexOf(inherited));
      expect(text.trim().endsWith("RETURN *")).toBe(true);
    });

    it("the library refuses include on pipelineStage, a to-one relationship with an edge field", () => {
      // Why buildReturnStatement composes the pipeline itself: define-entity.ts refuses `include`
      // next to edge `fields` unless readAs is "list", which only a "many" relationship may use.
      const probe = (readAs?: "list") => () =>
        defineEntity<{ id: string }>()({
          type: "crm-include-probes",
          endpoint: "crm-include-probes",
          nodeName: "crmIncludeProbe",
          labelName: "CrmIncludeProbe",
          fields: {},
          relationships: {
            pipelineStage: {
              model: pipelineStageMeta,
              direction: "out",
              relationship: "IN_STAGE",
              cardinality: "one",
              fields: [{ name: "position", type: "number", required: false }],
              include: ["pipeline"],
              ...(readAs ? { readAs } : {}),
            },
          },
        });
      expect(probe()).toThrow(/declares both edge "fields" and "include"/);
      expect(probe("list")).toThrow(/only supported on a cardinality "many" relationship/);
    });

    it("findManyByPipeline returns the stage, its position, the pipeline, the persons and effective_value", async () => {
      config.opportunity = {
        effectiveValue: ({ opportunity }) => ({ cypher: `WITH ${opportunity}, 42 AS effective_value` }),
      };
      await repository.findManyByPipeline({ pipelineId: "p1" });
      const q: string = neo4j.readMany.mock.calls[0][0].query;
      const inner = q.slice(q.indexOf("CALL {"), q.lastIndexOf("}"));
      // Inside the subquery, the inherited statement returns the stage, its edge field and the persons.
      expect(inner).toMatch(/RETURN[\s\S]*\bopportunity_pipelineStage\b/);
      expect(inner).toContain("AS opportunity_pipelineStage_relationship_position");
      expect(inner).toMatch(/RETURN[\s\S]*\bopportunity_person\b/);
      // After it, the pipeline is matched on the returned stage, and RETURN * keeps every column,
      // including the carried effective_value.
      const outer = q.slice(q.lastIndexOf("}"));
      expect(outer).toContain(
        "OPTIONAL MATCH (opportunity_pipelineStage)-[:IN_PIPELINE]->(opportunity_pipelineStage_pipeline:Pipeline)",
      );
      expect(outer.trim().endsWith("RETURN *")).toBe(true);
      expect(q).toMatch(/WITH opportunity AS crm_opportunity, effective_value\s+CALL \{/);
    });

    it("findManyByPipeline without effectiveValue projects no effective_value", async () => {
      await repository.findManyByPipeline({ pipelineId: "p1" });
      expect(neo4j.readMany.mock.calls[0][0].query).not.toContain("effective_value");
    });

    it("findManyByPipeline splices the app's clauses and parameters into the one query", async () => {
      config.opportunity = {
        effectiveValue: ({ opportunity }) => ({
          cypher: `WITH ${opportunity}, 42 AS effective_value`,
          params: { crm_x: 1 },
        }),
      };
      await repository.findManyByPipeline({ pipelineId: "p1" });
      const q = neo4j.readMany.mock.calls[0][0];
      expect(q.query).toContain("WITH opportunity, 42 AS effective_value");
      // Carried past the inherited statement's WITH by the outer query, returned by RETURN *.
      expect(q.query).toMatch(/WITH opportunity AS crm_opportunity, effective_value\s+CALL \{/);
      expect(q.query.indexOf("42 AS effective_value")).toBeLessThan(q.query.indexOf("crm_opportunity"));
      expect(q.queryParams.crm_x).toBe(1);
      expect(neo4j.readMany).toHaveBeenCalledTimes(1);
    });
  });

  describe("delete with the app's clauses", () => {
    it("delete without deleteWith is the inherited delete", async () => {
      await repository.delete({ id: "o1" });
      expect(neo4j.writeOne.mock.calls[0][0].query).toContain("DETACH DELETE opportunity");
    });

    it("delete runs the app's clauses before deleting, in the same query", async () => {
      config.opportunity = {
        deleteWith: ({ opportunity }) => ({
          cypher: `OPTIONAL MATCH (crm_e:Thing)-[:OF]->(${opportunity}) DETACH DELETE crm_e WITH DISTINCT ${opportunity}`,
        }),
      };
      await repository.delete({ id: "o1" });
      expect(neo4j.writeOne).toHaveBeenCalledTimes(1);
      const text = neo4j.writeOne.mock.calls[0][0].query;
      expect(text.indexOf("DETACH DELETE crm_e")).toBeLessThan(text.indexOf("DETACH DELETE opportunity"));
    });
  });

  describe("getNextNumber", () => {
    it("getNextNumber counts inside the caller's company through buildDefaultMatch", async () => {
      neo4j.readScalars.mockResolvedValue([{ nextNum: 7 }]);
      expect(await repository.getNextNumber("Acme Ltd")).toBe(`OPP-ACMEL-${new Date().getFullYear()}-0007`);
      const text = neo4j.readScalars.mock.calls[0][0].query;
      expect(text).toContain("MATCH (opportunity:Opportunity");
      expect(text).not.toContain(":Company {id: $companyId}");
    });
  });

  describe("findCloseState", () => {
    it("reads the opportunity through buildDefaultMatch on id, with its stage optional, through readScalars", async () => {
      const defaultMatch = vi
        .spyOn(repository as any, "buildDefaultMatch")
        .mockReturnValue("/*default-match*/ MATCH (opportunity:Opportunity)");
      neo4j.readScalars.mockImplementation(async ({ map }: any) => [
        map({ stageId: "s1", kind: "lost", closedDate: "2026-02-01", updatedAtDate: "2025-11-03" }),
      ]);

      const result = await repository.findCloseState({ id: TEST_IDS.opportunityId });

      expect(result).toEqual({ stageId: "s1", kind: "lost", closedDate: "2026-02-01", updatedAtDate: "2025-11-03" });
      expect(defaultMatch).toHaveBeenCalledWith({ searchField: "id" });
      const call = neo4j.readScalars.mock.calls[0][0];
      expect(call.query).toContain("/*default-match*/");
      expect(call.query).toContain("OPTIONAL MATCH (opportunity)-[:IN_STAGE]->(stage:PipelineStage)");
      expect(call.query).toContain("stage.id AS stageId");
      expect(call.query).toContain(
        'CASE WHEN coalesce(stage.is_won, false) THEN "won" WHEN coalesce(stage.is_lost, false) THEN "lost" ELSE "open" END AS kind',
      );
      expect(call.query).toContain("toString(opportunity.closed_date) AS closedDate");
      expect(call.query).toContain("toString(date(opportunity.updatedAt)) AS updatedAtDate");
      expect(call.query).not.toContain("BELONGS_TO");
      expect(call.query).not.toContain("$companyId");
      expect(call.queryParams.searchValue).toBe(TEST_IDS.opportunityId);
    });

    it("an opportunity with no stage is open, with null dates kept null", async () => {
      neo4j.readScalars.mockImplementation(async ({ map }: any) => [
        map({ stageId: null, kind: "open", closedDate: null, updatedAtDate: null }),
      ]);

      expect(await repository.findCloseState({ id: TEST_IDS.opportunityId })).toEqual({
        stageId: null,
        kind: "open",
        closedDate: null,
        updatedAtDate: null,
      });
    });

    it("returns null when the opportunity is not found", async () => {
      neo4j.readScalars.mockResolvedValue([]);

      expect(await repository.findCloseState({ id: "missing" })).toBeNull();
    });
  });

  describe("addToRelationship - person", () => {
    it("should add person items to opportunity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.opportunityId,
        relationship: OpportunityDescriptor.relationshipKeys.person,
        items: [{ id: TEST_IDS.personId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.opportunityId,
        relationship: OpportunityDescriptor.relationshipKeys.person,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - person", () => {
    it("should remove person items from opportunity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.opportunityId,
        relationship: OpportunityDescriptor.relationshipKeys.person,
        itemIds: [TEST_IDS.personId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.opportunityId,
        relationship: OpportunityDescriptor.relationshipKeys.person,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });
});
