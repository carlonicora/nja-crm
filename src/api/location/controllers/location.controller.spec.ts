import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { listRoutesOrderByFallback } from "../../__tests__/list-routes.helper";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildLocationController } from "./location.controller";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { buildLocationDtos } from "../dtos/location.dtos";
import { LocationService } from "../services/location.service";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

describe("LocationController", () => {
  const descriptors = buildCrmDescriptors({});
  const LocationController = buildLocationController({}, descriptors, buildLocationDtos({}));
  let controller: any;
  let locationService: Mocked<LocationService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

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

  const MOCK_POST_DTO = {
    data: {
      type: "locations",
      attributes: {
        address: "test-address",
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "locations",
      id: TEST_IDS.locationId,
      attributes: {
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
    const mockLocationService = {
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
      controllers: [LocationController],
      providers: [
        {
          provide: LocationService,
          useValue: mockLocationService,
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

    controller = module.get(LocationController);
    locationService = module.get<LocationService>(LocationService) as Mocked<LocationService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("list routes", () => {
    it("read sort and, for old callers, orderBy on every list route", () => {
      const routes = listRoutesOrderByFallback(LocationController);
      expect(Object.keys(routes)).toHaveLength(3);
      expect(Object.values(routes).every(Boolean)).toBe(true);
    });
  });

  describe("findAll", () => {
    it("should return a list of location entities", async () => {
      locationService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(locationService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      locationService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(locationService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      locationService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(locationService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });

    it("accepts the legacy orderBy as a fallback and forwards it to the service", async () => {
      locationService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined, "name DESC");

      expect(locationService.find).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: "name DESC", sort: undefined }),
      );
    });

    it("forwards both sort and orderBy, so the service uses sort and ignores orderBy", async () => {
      locationService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "-name", "name DESC");

      expect(locationService.find).toHaveBeenCalledWith(
        expect.objectContaining({ sort: "-name", orderBy: "name DESC" }),
      );
    });
  });

  describe("findById", () => {
    it("should return a single location entity", async () => {
      locationService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { locationId: TEST_IDS.locationId },
      } as unknown as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.locationId);

      expect(locationService.findById).toHaveBeenCalledWith({ id: TEST_IDS.locationId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new location entity", async () => {
      locationService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(locationService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("locations");
    });
  });

  describe("update", () => {
    it("should update an existing location entity", async () => {
      locationService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { locationId: TEST_IDS.locationId },
      } as unknown as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(locationService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("locations", TEST_IDS.locationId);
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
        params: { locationId: TEST_IDS.locationId },
      } as unknown as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(locationService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("types its body with the PATCH DTO and partially updates the location", async () => {
      const types = Reflect.getMetadata("design:paramtypes", LocationController.prototype, "patch");
      expect(types[2].name).toBe("LocationPatchDTO");

      locationService.patchFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { locationId: TEST_IDS.locationId },
      } as unknown as AuthenticatedRequest;
      const patchDTO = { data: { type: "locations", id: TEST_IDS.locationId, attributes: { address: "Via Roma 1" } } };

      await controller.patch(requestWithParams, mockReply, patchDTO as any);

      expect(locationService.patchFromDTO).toHaveBeenCalled();
      expect(locationService.putFromDTO).not.toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("locations", TEST_IDS.locationId);
    });
  });

  describe("delete", () => {
    it("should delete an existing location entity", async () => {
      locationService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { locationId: TEST_IDS.locationId },
      } as unknown as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.locationId);

      expect(locationService.delete).toHaveBeenCalledWith({ id: TEST_IDS.locationId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("locations", TEST_IDS.locationId);
    });
  });

  describe("findByAccount", () => {
    it("should find location entities by account", async () => {
      locationService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByAccount(mockReply, TEST_IDS.accountId, {}, undefined, undefined, undefined);

      expect(locationService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.location.relationshipKeys.account,
          id: TEST_IDS.accountId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByPerson", () => {
    it("should find location entities by person", async () => {
      locationService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByPerson(mockReply, TEST_IDS.personId, {}, undefined, undefined, undefined);

      expect(locationService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.location.relationshipKeys.person,
          id: TEST_IDS.personId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });
});
