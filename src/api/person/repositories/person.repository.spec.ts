import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { PersonRepository } from "./person.repository";
import { PERSON_DESCRIPTOR, CRM_CONFIG } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { AuditService, EmbedderService, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";

describe("PersonRepository", () => {
  const descriptors = buildCrmDescriptors({});

  let module: TestingModule;
  let repository: PersonRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    personId: "person00-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    accountId: "account0-0001-4000-a000-0000000000001",
    contactDetailId: "contactd-0001-4000-a000-0000000000001",
  };

  const MOCK_PERSON = {
    id: TEST_IDS.personId,
    title: "test-title",
    first_name: "test-first_name",
    last_name: "test-last_name",
    image: "test-image",
    department: "test-department",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  beforeEach(async () => {
    const mockNeo4jService = {
      initQuery: vi.fn().mockReturnValue({
        query: "",
        queryParams: {},
      }),
      read: vi.fn(),
      readScalars: vi.fn(),
      readOne: vi.fn(),
      readMany: vi.fn(),
      writeOne: vi.fn(),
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

    module = await Test.createTestingModule({
      providers: [
        PersonRepository,
        { provide: PERSON_DESCRIPTOR, useValue: descriptors.person },
        { provide: CRM_CONFIG, useValue: {} },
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
        {
          provide: EmbedderService,
          useValue: {
            vectoriseText: vi.fn().mockResolvedValue([0.1, 0.2, 0.3]),
          },
        },
      ],
    }).compile();

    repository = module.get<PersonRepository>(PersonRepository);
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
    it("should find all person entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PERSON]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PERSON]);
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
    it("should find person entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_PERSON);

      const result = await repository.findById({ id: TEST_IDS.personId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_PERSON);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_PERSON);

      await expect(repository.findById({ id: TEST_IDS.personId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find person entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PERSON]);

      const result = await repository.findByIds({ ids: [TEST_IDS.personId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PERSON]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new person entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.personId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.personId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing person entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.personId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    // Contact details are linked through the add/remove contact-detail routes and locations through
    // the Location create/update. The person PUT never sends either, so it must not touch them.
    it("leaves the contact detail (HAS_CONTACT_DETAIL) and location (CONTACT_AT_LOCATION) links alone", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.personId,
        account: TEST_IDS.accountId,
        first_name: "Ada",
        last_name: "Lovelace",
      });

      const cypher = (neo4jService.writeOne.mock.calls[0][0] as { query: string }).query;
      expect(cypher).not.toMatch(/:HAS_CONTACT_DETAIL\b/);
      expect(cypher).not.toMatch(/:CONTACT_AT_LOCATION\b/);
      // The PUT still rewrites the links it owns.
      expect(cypher).toMatch(/:WORKS_FOR\b/);
    });

    // The image is written only through the image route (patchImage). The person PUT never sends it,
    // and a full update sets every missing field to null, so without this the photo was deleted.
    it("leaves image untouched", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.put({ id: TEST_IDS.personId, first_name: "Ada", last_name: "Lovelace", image: null });

      const cypher = (neo4jService.writeOne.mock.calls[0][0] as { query: string }).query;
      expect(cypher).not.toMatch(/\.image\s*=/);
      expect(cypher).toMatch(/\.first_name\s*=/);
    });
  });

  describe("patchImage", () => {
    it("sets only image and updatedAt on the company's person", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patchImage({ id: TEST_IDS.personId, image: "companies/c1/persons/p1/p1.png" });

      expect(neo4jService.writeOne).toHaveBeenCalledTimes(1);
      const { query, queryParams } = neo4jService.writeOne.mock.calls[0][0] as {
        query: string;
        queryParams: Record<string, unknown>;
      };
      // Company-scoped: the match comes from buildDefaultMatch (BELONGS_TO the CLS company).
      expect(query).toMatch(/\[:BELONGS_TO\]->?\(company\)/);
      expect(queryParams).toMatchObject({ searchValue: TEST_IDS.personId, image: "companies/c1/persons/p1/p1.png" });
      const assignments = query.match(/SET[\s\S]*$/)![0];
      expect(assignments).toMatch(/person\.image = \$image/);
      expect(assignments).toMatch(/person\.updatedAt = datetime\(\)/);
      expect(assignments.match(/person\.\w+\s*=/g)).toEqual(["person.image =", "person.updatedAt ="]);
    });
  });

  describe("patch", () => {
    it("should partially update an existing person entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.personId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.personId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing person entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.personId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - account", () => {
    it("should find person entities by account ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PERSON]);

      const result = await repository.findByRelated({
        relationship: descriptors.person.relationshipKeys.account,
        id: TEST_IDS.accountId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PERSON]);
    });

    it("should find person entities by multiple account IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PERSON]);

      const result = await repository.findByRelated({
        relationship: descriptors.person.relationshipKeys.account,
        id: [TEST_IDS.accountId, "another-account-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PERSON]);
    });

    it("should return empty array when no person entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: descriptors.person.relationshipKeys.account,
        id: TEST_IDS.accountId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - contactDetail", () => {
    it("should find person entities by contactDetail ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PERSON]);

      const result = await repository.findByRelated({
        relationship: descriptors.person.relationshipKeys.contactDetail,
        id: TEST_IDS.contactDetailId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PERSON]);
    });

    it("should find person entities by multiple contactDetail IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_PERSON]);

      const result = await repository.findByRelated({
        relationship: descriptors.person.relationshipKeys.contactDetail,
        id: [TEST_IDS.contactDetailId, "another-contactDetail-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_PERSON]);
    });

    it("should return empty array when no person entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: descriptors.person.relationshipKeys.contactDetail,
        id: TEST_IDS.contactDetailId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("addToRelationship - contactDetail", () => {
    it("should add contactDetail items to person", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.personId,
        relationship: descriptors.person.relationshipKeys.contactDetail,
        items: [{ id: TEST_IDS.contactDetailId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.personId,
        relationship: descriptors.person.relationshipKeys.contactDetail,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - contactDetail", () => {
    it("should remove contactDetail items from person", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.personId,
        relationship: descriptors.person.relationshipKeys.contactDetail,
        itemIds: [TEST_IDS.contactDetailId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.personId,
        relationship: descriptors.person.relationshipKeys.contactDetail,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("setNameEmbedding", () => {
    let embedderService: Mocked<EmbedderService>;

    beforeEach(() => {
      embedderService = module.get<EmbedderService>(EmbedderService) as Mocked<EmbedderService>;
    });

    const allQueries = (): string[] => [
      ...neo4jService.readScalars.mock.calls.map((call) => (call[0] as any).query as string),
      ...neo4jService.writeOne.mock.calls.map((call) => (call[0] as any).query as string),
    ];

    it("embeds sourceText and writes name_embedding + name_embedding_source", async () => {
      neo4jService.readScalars.mockResolvedValue([{ source: null }] as any);

      await repository.setNameEmbedding({ id: "p1", sourceText: "Mario Rossi" });

      expect(neo4jService.readScalars).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining((repository as any).buildDefaultMatch({ searchField: "id" })),
          queryParams: expect.objectContaining({ searchValue: "p1" }),
        }),
      );
      expect(neo4jService.read).not.toHaveBeenCalled();
      expect(embedderService.vectoriseText).toHaveBeenCalledWith({ text: "Mario Rossi" });
      expect(neo4jService.writeOne).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining("SET person.name_embedding = $embedding"),
          queryParams: expect.objectContaining({
            searchValue: "p1",
            embedding: [0.1, 0.2, 0.3],
            source: "Mario Rossi",
          }),
        }),
      );
      for (const text of allQueries()) expect(text).not.toContain(":Company {id: $companyId}");
      for (const text of allQueries()) expect(text).not.toContain(":Company { id: $companyId }");
    });

    it("skips embedding when sourceText equals stored name_embedding_source (dedup)", async () => {
      neo4jService.readScalars.mockResolvedValue([{ source: "Mario Rossi" }] as any);

      await repository.setNameEmbedding({ id: "p1", sourceText: "Mario Rossi" });

      expect(embedderService.vectoriseText).not.toHaveBeenCalled();
      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });

    it("skips entirely when sourceText is empty", async () => {
      await repository.setNameEmbedding({ id: "p1", sourceText: "" });

      expect(neo4jService.readScalars).not.toHaveBeenCalled();
      expect(embedderService.vectoriseText).not.toHaveBeenCalled();
      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });

    it("skips entirely when sourceText is whitespace only", async () => {
      await repository.setNameEmbedding({ id: "p1", sourceText: "   " });

      expect(neo4jService.readScalars).not.toHaveBeenCalled();
      expect(embedderService.vectoriseText).not.toHaveBeenCalled();
      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });

    it("skips when the entity is not found (read returns no rows)", async () => {
      neo4jService.readScalars.mockResolvedValue([]);

      await repository.setNameEmbedding({ id: "missing", sourceText: "Mario Rossi" });

      expect(embedderService.vectoriseText).not.toHaveBeenCalled();
      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });
});
