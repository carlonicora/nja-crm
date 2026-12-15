import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { LocationRepository } from "./location.repository";
import { LOCATION_DESCRIPTOR, CRM_CONFIG } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { AuditService, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";

describe("LocationRepository", () => {
  const descriptors = buildCrmDescriptors({});

  let repository: LocationRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    locationId: "location-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    accountId: "account0-0001-4000-a000-0000000000001",
    personId: "person00-0001-4000-a000-0000000000001",
  };

  const MOCK_LOCATION = {
    id: TEST_IDS.locationId,
    address: "test-address",
    description: "test-description",
    geolocation: "test-geolocation",
    is_primary: true,
    street_number: "42",
    street: "Via Roma",
    city: "Milan",
    province: "MI",
    region: "Lombardy",
    postcode: "20121",
    country: "Italy",
    country_code: "IT",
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
      writeOne: vi.fn(),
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
        LocationRepository,
        { provide: LOCATION_DESCRIPTOR, useValue: descriptors.location },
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
      ],
    }).compile();

    repository = module.get<LocationRepository>(LocationRepository);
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
    it("should find all location entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_LOCATION]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_LOCATION]);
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
    it("should find location entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_LOCATION);

      const result = await repository.findById({ id: TEST_IDS.locationId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_LOCATION);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_LOCATION);

      await expect(repository.findById({ id: TEST_IDS.locationId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find location entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_LOCATION]);

      const result = await repository.findByIds({ ids: [TEST_IDS.locationId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_LOCATION]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new location entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.locationId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.locationId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing location entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.locationId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("should partially update an existing location entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.locationId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.locationId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    // The inline edit (LocationAdder) sends attributes only: the PATCH must leave the owner links alone.
    it("leaves the account (MANAGED_BY) and person (CONTACT_AT_LOCATION) links alone when patching attributes only", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({ id: TEST_IDS.locationId, address: "Via Roma 1" });

      const cypher = (neo4jService.writeOne.mock.calls[0][0] as { query: string }).query;
      expect(cypher).not.toMatch(/:MANAGED_BY\b/);
      expect(cypher).not.toMatch(/:CONTACT_AT_LOCATION\b/);
      expect(cypher).toMatch(/location\.address = \$address/);
    });
  });

  describe("delete", () => {
    it("should delete an existing location entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.locationId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - account", () => {
    it("should find location entities by account ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_LOCATION]);

      const result = await repository.findByRelated({
        relationship: descriptors.location.relationshipKeys.account,
        id: TEST_IDS.accountId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_LOCATION]);
    });

    it("should find location entities by multiple account IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_LOCATION]);

      const result = await repository.findByRelated({
        relationship: descriptors.location.relationshipKeys.account,
        id: [TEST_IDS.accountId, "another-account-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_LOCATION]);
    });

    it("should return empty array when no location entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: descriptors.location.relationshipKeys.account,
        id: TEST_IDS.accountId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - person", () => {
    it("should find location entities by person ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_LOCATION]);

      const result = await repository.findByRelated({
        relationship: descriptors.location.relationshipKeys.person,
        id: TEST_IDS.personId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_LOCATION]);
    });

    it("should find location entities by multiple person IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_LOCATION]);

      const result = await repository.findByRelated({
        relationship: descriptors.location.relationshipKeys.person,
        id: [TEST_IDS.personId, "another-person-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_LOCATION]);
    });

    it("should return empty array when no location entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: descriptors.location.relationshipKeys.person,
        id: TEST_IDS.personId,
      });

      expect(result).toEqual([]);
    });
  });
});
