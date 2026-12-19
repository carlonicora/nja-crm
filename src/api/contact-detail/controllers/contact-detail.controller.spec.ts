import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { listRoutesOrderByFallback } from "../../__tests__/list-routes.helper";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildContactDetailController } from "./contact-detail.controller";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { buildContactDetailDtos } from "../dtos/contact-detail.dtos";
import { ContactDetailService } from "../services/contact-detail.service";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

describe("ContactDetailController", () => {
  const descriptors = buildCrmDescriptors({});
  const ContactDetailController = buildContactDetailController({}, descriptors, buildContactDetailDtos({}));
  let controller: any;
  let contactDetailService: Mocked<ContactDetailService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

  const TEST_IDS = {
    contactDetailId: "contactd-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_CONTACTDETAIL = {
    id: TEST_IDS.contactDetailId,
    value: "test-value",
    contactDetailType: ["test-contactDetailType-1", "test-contactDetailType-2"],
    label: "test-label",
    isPrimary: true,
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "contact-details",
      id: TEST_IDS.contactDetailId,
      attributes: MOCK_CONTACTDETAIL,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "contact-details",
        id: TEST_IDS.contactDetailId,
        attributes: MOCK_CONTACTDETAIL,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "contact-details",
      attributes: {
        value: "test-value",
        contactDetailType: ["test-contactDetailType-1", "test-contactDetailType-2"],
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "contact-details",
      id: TEST_IDS.contactDetailId,
      attributes: {
        value: "test-value",
        contactDetailType: ["test-contactDetailType-1", "test-contactDetailType-2"],
        label: "test-label",
        isPrimary: true,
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
    const mockContactDetailService = {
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
      controllers: [ContactDetailController],
      providers: [
        {
          provide: ContactDetailService,
          useValue: mockContactDetailService,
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

    controller = module.get(ContactDetailController);
    contactDetailService = module.get<ContactDetailService>(ContactDetailService) as Mocked<ContactDetailService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("list routes", () => {
    it("read sort and, for old callers, orderBy on every list route", () => {
      const routes = listRoutesOrderByFallback(ContactDetailController);
      expect(Object.keys(routes)).toHaveLength(1);
      expect(Object.values(routes).every(Boolean)).toBe(true);
    });
  });

  describe("findAll", () => {
    it("should return a list of contactDetail entities", async () => {
      contactDetailService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(contactDetailService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      contactDetailService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(contactDetailService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      contactDetailService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(contactDetailService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });

    it("accepts the legacy orderBy as a fallback and forwards it to the service", async () => {
      contactDetailService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined, "name DESC");

      expect(contactDetailService.find).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: "name DESC", sort: undefined }),
      );
    });

    it("forwards both sort and orderBy, so the service uses sort and ignores orderBy", async () => {
      contactDetailService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "-name", "name DESC");

      expect(contactDetailService.find).toHaveBeenCalledWith(
        expect.objectContaining({ sort: "-name", orderBy: "name DESC" }),
      );
    });
  });

  describe("findById", () => {
    it("should return a single contactDetail entity", async () => {
      contactDetailService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { contactDetailId: TEST_IDS.contactDetailId },
      } as unknown as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.contactDetailId);

      expect(contactDetailService.findById).toHaveBeenCalledWith({ id: TEST_IDS.contactDetailId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new contactDetail entity", async () => {
      contactDetailService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(contactDetailService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("contact-details");
    });
  });

  describe("update", () => {
    it("should update an existing contactDetail entity", async () => {
      contactDetailService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { contactDetailId: TEST_IDS.contactDetailId },
      } as unknown as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(contactDetailService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("contact-details", TEST_IDS.contactDetailId);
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
        params: { contactDetailId: TEST_IDS.contactDetailId },
      } as unknown as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(contactDetailService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing contactDetail entity", async () => {
      contactDetailService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { contactDetailId: TEST_IDS.contactDetailId },
      } as unknown as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.contactDetailId);

      expect(contactDetailService.delete).toHaveBeenCalledWith({ id: TEST_IDS.contactDetailId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("contact-details", TEST_IDS.contactDetailId);
    });
  });
});
