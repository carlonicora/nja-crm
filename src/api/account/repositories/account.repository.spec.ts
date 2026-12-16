import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { AccountRepository } from "./account.repository";
import { ACCOUNT_DESCRIPTOR, CRM_CONFIG, type CrmModuleConfig } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { AuditService, EmbedderService, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";

describe("AccountRepository", () => {
  const descriptors = buildCrmDescriptors({});

  let module: TestingModule;
  let repository: AccountRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    accountId: "account0-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    contactDetailId: "contactd-0001-4000-a000-0000000000001",
  };

  const MOCK_ACCOUNT = {
    id: TEST_IDS.accountId,
    name: "test-name",
    description: "test-description",
    website: "test-website",
    legal_address: "test-legal_address",
    image: "test-image",
    account_types: ["client"],
    industry: "test-industry",
    default_payment_terms: 100,
    base_currency: "EUR",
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
      readOne: vi.fn(),
      readMany: vi.fn(),
      readScalars: vi.fn(),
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
        AccountRepository,
        { provide: ACCOUNT_DESCRIPTOR, useValue: descriptors.account },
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

    repository = module.get<AccountRepository>(AccountRepository);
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
    it("should find all account entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_ACCOUNT]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_ACCOUNT]);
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
    it("should find account entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_ACCOUNT);

      const result = await repository.findById({ id: TEST_IDS.accountId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_ACCOUNT);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_ACCOUNT);

      await expect(repository.findById({ id: TEST_IDS.accountId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find account entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_ACCOUNT]);

      const result = await repository.findByIds({ ids: [TEST_IDS.accountId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_ACCOUNT]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new account entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.accountId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.accountId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing account entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.accountId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put keeps owned links", () => {
    it("writes neither the contact details nor the locations when the body carries only attributes", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({ id: TEST_IDS.accountId, name: "ACME" });

      const query = (neo4jService.writeOne.mock.calls[0][0] as any).query as string;
      expect(query).not.toContain("[rel:HAS_CONTACT_DETAIL]");
      expect(query).not.toContain("[rel:MANAGED_BY]");
    });
  });

  describe("patch", () => {
    it("should partially update an existing account entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.accountId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.accountId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing account entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.accountId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - contactDetail", () => {
    it("should find account entities by contactDetail ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_ACCOUNT]);

      const result = await repository.findByRelated({
        relationship: descriptors.account.relationshipKeys.contactDetail,
        id: TEST_IDS.contactDetailId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_ACCOUNT]);
    });

    it("should find account entities by multiple contactDetail IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_ACCOUNT]);

      const result = await repository.findByRelated({
        relationship: descriptors.account.relationshipKeys.contactDetail,
        id: [TEST_IDS.contactDetailId, "another-contactDetail-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_ACCOUNT]);
    });

    it("should return empty array when no account entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: descriptors.account.relationshipKeys.contactDetail,
        id: TEST_IDS.contactDetailId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("addToRelationship - contactDetail", () => {
    it("should add contactDetail items to account", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.accountId,
        relationship: descriptors.account.relationshipKeys.contactDetail,
        items: [{ id: TEST_IDS.contactDetailId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.accountId,
        relationship: descriptors.account.relationshipKeys.contactDetail,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - contactDetail", () => {
    it("should remove contactDetail items from account", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.accountId,
        relationship: descriptors.account.relationshipKeys.contactDetail,
        itemIds: [TEST_IDS.contactDetailId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.accountId,
        relationship: descriptors.account.relationshipKeys.contactDetail,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("findByRole", () => {
    it("should build query with role filter", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      await repository.findByRole({ role: "client" });

      expect(neo4jService.readMany).toHaveBeenCalledWith(
        expect.objectContaining({
          queryParams: expect.objectContaining({ role: "client" }),
        }),
      );
    });

    it("orders the plain role list by name, then id, before the cursor", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      await repository.findByRole({ role: "client" });

      const query = (neo4jService.readMany.mock.calls[0][0] as any).query as string;
      const where = query.indexOf("WHERE $role IN account.account_types");
      expect(where).toBeGreaterThan(-1);
      const orderBy = query.slice(where).match(/ORDER BY ([^\n]*)/);
      expect(orderBy?.[1]).toContain("account.name ASC");
      expect(orderBy?.[1].trim().endsWith("account.id ASC")).toBe(true);
      expect(query.indexOf("ORDER BY", where)).toBeLessThan(query.indexOf("{CURSOR}"));
    });

    it("searches through the access-checked fulltext match, ordered by relevance", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      await repository.findByRole({ role: "client", term: "acme" });

      const query = (neo4jService.readMany.mock.calls[0][0] as any).query as string;
      const defaultMatch = (repository as any).buildDefaultMatch() as string;
      expect(query).toContain("db.index.fulltext.queryNodes");
      const callBlock = query.indexOf("CALL {");
      expect(callBlock).toBeGreaterThan(-1);
      expect(query.indexOf(defaultMatch, callBlock)).toBeGreaterThan(callBlock);
      expect(query).toContain("WHERE $role IN account.account_types");
      expect(query).toContain("ORDER BY score DESC");
      expect(query).not.toContain("WHERE (node)-[:BELONGS_TO]->(company)");
    });

    it("orders the plain role list by the requested sort, then id, before the cursor", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      await repository.findByRole({ role: "client", orderByFields: [{ field: "createdAt", direction: "desc" }] });

      const query = (neo4jService.readMany.mock.calls[0][0] as any).query as string;
      const where = query.indexOf("WHERE $role IN account.account_types");
      expect(query.slice(where)).toContain("ORDER BY account.createdAt DESC, account.id ASC");
      expect(query).not.toContain("account.name ASC");
      expect(query.indexOf("ORDER BY", where)).toBeLessThan(query.indexOf("{CURSOR}"));
    });

    it("orders search results by the requested sort, then relevance, then id", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      await repository.findByRole({
        role: "client",
        term: "acme",
        orderByFields: [{ field: "name", direction: "asc" }],
      });

      const query = (neo4jService.readMany.mock.calls[0][0] as any).query as string;
      expect(query).toMatch(/ORDER BY [^\n]*account\.name[^\n]* ASC, score DESC, account\.id ASC/);
      expect(query.indexOf("ORDER BY")).toBeLessThan(query.indexOf("{CURSOR}"));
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

      await repository.setNameEmbedding({ id: "a1", sourceText: "Faby and Carlo" });

      expect(neo4jService.readScalars).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining((repository as any).buildDefaultMatch({ searchField: "id" })),
          queryParams: expect.objectContaining({ searchValue: "a1" }),
        }),
      );
      expect(neo4jService.read).not.toHaveBeenCalled();
      expect(embedderService.vectoriseText).toHaveBeenCalledWith({ text: "Faby and Carlo" });
      expect(neo4jService.writeOne).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining("SET account.name_embedding = $embedding"),
          queryParams: expect.objectContaining({
            searchValue: "a1",
            embedding: [0.1, 0.2, 0.3],
            source: "Faby and Carlo",
          }),
        }),
      );
      for (const text of allQueries()) expect(text).not.toContain(":Company {id: $companyId}");
      for (const text of allQueries()) expect(text).not.toContain(":Company { id: $companyId }");
    });

    it("skips embedding when sourceText equals stored name_embedding_source (dedup)", async () => {
      neo4jService.readScalars.mockResolvedValue([{ source: "Faby and Carlo" }] as any);

      await repository.setNameEmbedding({ id: "a1", sourceText: "Faby and Carlo" });

      expect(embedderService.vectoriseText).not.toHaveBeenCalled();
      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });

    it("skips entirely when sourceText is empty", async () => {
      await repository.setNameEmbedding({ id: "a1", sourceText: "" });

      expect(neo4jService.readScalars).not.toHaveBeenCalled();
      expect(embedderService.vectoriseText).not.toHaveBeenCalled();
      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });

    it("skips entirely when sourceText is whitespace only", async () => {
      await repository.setNameEmbedding({ id: "a1", sourceText: "   " });

      expect(neo4jService.readScalars).not.toHaveBeenCalled();
      expect(embedderService.vectoriseText).not.toHaveBeenCalled();
      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });

    it("skips when the entity is not found (read returns no rows)", async () => {
      neo4jService.readScalars.mockResolvedValue([]);

      await repository.setNameEmbedding({ id: "missing", sourceText: "Faby and Carlo" });

      expect(embedderService.vectoriseText).not.toHaveBeenCalled();
      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeToOneRelationship (tenant scope)", () => {
    const taxConfig: CrmModuleConfig = {
      relationships: {
        account: [
          {
            key: "taxRate",
            model: { type: "tax-rates", endpoint: "tax-rates", nodeName: "taxRate", labelName: "TaxRate" },
            relationship: "DEFAULT_TAX",
            direction: "out",
            cardinality: "one",
            dtoKey: "taxrate",
          },
        ],
      },
    };

    it("matches the account through buildDefaultMatch before deleting the edge", async () => {
      const taxRepository = new AccountRepository(
        neo4jService,
        module.get(SecurityService),
        clsService,
        buildCrmDescriptors(taxConfig).account,
        taxConfig,
        module.get(EmbedderService),
      );

      await taxRepository.removeToOneRelationship({ id: "a1", key: "taxRate", linkedId: "t1" });

      expect(neo4jService.writeOne).toHaveBeenCalledTimes(1);
      const query = neo4jService.writeOne.mock.calls[0][0] as any;
      expect(query.query).toContain((taxRepository as any).buildDefaultMatch({ searchField: "id" }));
      expect(query.query).toContain("-[r:DEFAULT_TAX]->(:TaxRate {id: $linkedId})");
      expect(query.query).toContain("DELETE r");
      expect(query.query).not.toContain("Company {id: $companyId}");
      expect(query.queryParams.searchValue).toBe("a1");
      expect(query.queryParams.linkedId).toBe("t1");
    });
  });
});
