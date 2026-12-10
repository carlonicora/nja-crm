import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { NotFoundException, ForbiddenException } from "@nestjs/common";
import { LocationService } from "./location.service";
import { LOCATION_DESCRIPTOR, CRM_CONFIG } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { LocationRepository } from "../repositories/location.repository";
import { AuditService, JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";

describe("LocationService", () => {
  const descriptors = buildCrmDescriptors({});

  let service: LocationService;
  let repository: Mocked<LocationRepository>;
  let jsonApiService: Mocked<JsonApiService>;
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

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "locations",
      id: TEST_IDS.locationId,
      attributes: MOCK_LOCATION,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "locations",
        id: TEST_IDS.locationId,
        attributes: MOCK_LOCATION,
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
        LocationService,
        { provide: LOCATION_DESCRIPTOR, useValue: descriptors.location },
        { provide: CRM_CONFIG, useValue: {} },
        {
          provide: LocationRepository,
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

    service = module.get<LocationService>(LocationService);
    repository = module.get<LocationRepository>(LocationRepository) as Mocked<LocationRepository>;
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
    it("should return a list of location entities", async () => {
      repository.find.mockResolvedValue({
        data: [MOCK_LOCATION],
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
    it("should return a single location entity", async () => {
      repository.findById.mockResolvedValue(MOCK_LOCATION as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.findById({ id: TEST_IDS.locationId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.locationId });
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
    it("should create a new location entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_LOCATION as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.create({
        id: TEST_IDS.locationId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.locationId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_LOCATION as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.locationId,
          type: "locations",
          attributes: {},
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing location entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_LOCATION as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.put({
        id: TEST_IDS.locationId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.locationId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_LOCATION as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.locationId,
          type: "locations",
          attributes: {},
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing location entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_LOCATION as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patch({
        id: TEST_IDS.locationId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.locationId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_LOCATION as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.locationId,
          type: "locations",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing location entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_LOCATION,
        company: { id: TEST_IDS.companyId },
      } as any);
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.locationId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.locationId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.locationId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_LOCATION,
        company: { id: "different-company-id" },
      } as any);

      await expect(service.delete({ id: TEST_IDS.locationId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("findByRelated - account", () => {
    it("should find location entities by account ID", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [MOCK_LOCATION],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findByRelated({
        relationship: descriptors.location.relationshipKeys.account,
        id: TEST_IDS.accountId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.location.relationshipKeys.account,
          id: TEST_IDS.accountId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no location entities found", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [],
        meta: { total: 0 },
      } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      const result = await service.findByRelated({
        relationship: descriptors.location.relationshipKeys.account,
        id: TEST_IDS.accountId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - person", () => {
    it("should find location entities by person ID", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [MOCK_LOCATION],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findByRelated({
        relationship: descriptors.location.relationshipKeys.person,
        id: TEST_IDS.personId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.location.relationshipKeys.person,
          id: TEST_IDS.personId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no location entities found", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [],
        meta: { total: 0 },
      } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      const result = await service.findByRelated({
        relationship: descriptors.location.relationshipKeys.person,
        id: TEST_IDS.personId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });
});
