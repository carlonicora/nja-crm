import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { listRoutesOrderByFallback } from "../../__tests__/list-routes.helper";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildPersonController } from "./person.controller";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { buildPersonDtos } from "../dtos/person.dtos";
import { PersonService } from "../services/person.service";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

describe("PersonController", () => {
  const descriptors = buildCrmDescriptors({});
  const PersonController = buildPersonController({}, descriptors, buildPersonDtos({}));
  let controller: any;
  let personService: Mocked<PersonService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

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

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "persons",
      id: TEST_IDS.personId,
      attributes: MOCK_PERSON,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "persons",
        id: TEST_IDS.personId,
        attributes: MOCK_PERSON,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "persons",
      attributes: {},
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "persons",
      id: TEST_IDS.personId,
      attributes: {
        title: "test-title",
        first_name: "test-first_name",
        last_name: "test-last_name",
        image: "test-image",
        department: "test-department",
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
    const mockPersonService = {
      find: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      restrictWrites: vi.fn(async (data) => data),
      createFromDTO: vi.fn(),
      put: vi.fn(),
      putFromDTO: vi.fn(),
      patch: vi.fn(),
      patchFromDTO: vi.fn(),
      patchImage: vi.fn(),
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
      controllers: [PersonController],
      providers: [
        {
          provide: PersonService,
          useValue: mockPersonService,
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

    controller = module.get(PersonController);
    personService = module.get<PersonService>(PersonService) as Mocked<PersonService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("list routes", () => {
    it("read sort and, for old callers, orderBy on every list route", () => {
      const routes = listRoutesOrderByFallback(PersonController);
      expect(Object.keys(routes)).toHaveLength(3);
      expect(Object.values(routes).every(Boolean)).toBe(true);
    });
  });

  describe("findAll", () => {
    it("should return a list of person entities", async () => {
      personService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(personService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      personService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(personService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      personService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(personService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });

    it("accepts the legacy orderBy as a fallback and forwards it to the service", async () => {
      personService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined, "name DESC");

      expect(personService.find).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: "name DESC", sort: undefined }),
      );
    });

    it("forwards both sort and orderBy, so the service uses sort and ignores orderBy", async () => {
      personService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "-name", "name DESC");

      expect(personService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "-name", orderBy: "name DESC" }));
    });
  });

  describe("findById", () => {
    it("should return a single person entity", async () => {
      personService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { personId: TEST_IDS.personId },
      } as unknown as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.personId);

      expect(personService.findById).toHaveBeenCalledWith({ id: TEST_IDS.personId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new person entity", async () => {
      personService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(personService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("persons");
    });
  });

  describe("update", () => {
    it("should update an existing person entity", async () => {
      personService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { personId: TEST_IDS.personId },
      } as unknown as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(personService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("persons", TEST_IDS.personId);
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
        params: { personId: TEST_IDS.personId },
      } as unknown as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(personService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("updatePersonImage", () => {
    const IMAGE_DTO = {
      data: {
        type: "persons",
        id: TEST_IDS.personId,
        attributes: { image: "companies/c1/persons/p1/p1.png" },
      },
    };

    it("patches the image through the service and invalidates the person cache", async () => {
      personService.patchImage.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { personId: TEST_IDS.personId },
      } as unknown as AuthenticatedRequest;

      await controller.updatePersonImage(requestWithParams, mockReply, TEST_IDS.personId, IMAGE_DTO as any);

      expect(personService.patchImage).toHaveBeenCalledWith({ data: IMAGE_DTO.data });
      expect(personService.putFromDTO).not.toHaveBeenCalled();
      expect(personService.patchFromDTO).not.toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("persons", TEST_IDS.personId);
    });

    it("should throw PreconditionFailedException when ID in URL does not match ID in body", async () => {
      const requestWithParams = {
        ...mockRequest,
        params: { personId: TEST_IDS.personId },
      } as unknown as AuthenticatedRequest;

      await expect(
        controller.updatePersonImage(requestWithParams, mockReply, TEST_IDS.personId, {
          data: { ...IMAGE_DTO.data, id: "different-id" },
        } as any),
      ).rejects.toThrow(PreconditionFailedException);

      expect(personService.patchImage).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing person entity", async () => {
      personService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { personId: TEST_IDS.personId },
      } as unknown as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.personId);

      expect(personService.delete).toHaveBeenCalledWith({ id: TEST_IDS.personId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("persons", TEST_IDS.personId);
    });
  });

  describe("findByAccount", () => {
    it("should find person entities by account", async () => {
      personService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByAccount(mockReply, TEST_IDS.accountId, {}, undefined, undefined, undefined);

      expect(personService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.person.relationshipKeys.account,
          id: TEST_IDS.accountId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByContactDetail", () => {
    it("should find person entities by contactDetail", async () => {
      personService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByContactDetail(mockReply, TEST_IDS.contactDetailId, {}, undefined, undefined, undefined);

      expect(personService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.person.relationshipKeys.contactDetail,
          id: TEST_IDS.contactDetailId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("addContactdetails", () => {
    it("should add contactDetail items to person", async () => {
      personService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.addContactdetails(
        { ...mockRequest, params: { personId: TEST_IDS.personId } } as any,
        mockReply,
        TEST_IDS.personId,
        {
          data: [{ id: TEST_IDS.contactDetailId, type: "contact-detail" }],
        },
      );

      expect(personService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.personId,
          relationship: descriptors.person.relationshipKeys.contactDetail,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeContactdetails", () => {
    it("should remove contactDetail items from person", async () => {
      personService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.removeContactdetails(
        { ...mockRequest, params: { personId: TEST_IDS.personId } } as any,
        mockReply,
        TEST_IDS.personId,
        {
          data: [{ id: TEST_IDS.contactDetailId, type: "contact-detail" }],
        },
      );

      expect(personService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.personId,
          relationship: descriptors.person.relationshipKeys.contactDetail,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addContactDetail (single)", () => {
    it("should add single contactDetail to person", async () => {
      personService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.addContactDetail(
        { ...mockRequest, params: { personId: TEST_IDS.personId } } as any,
        mockReply,
        TEST_IDS.personId,
        TEST_IDS.contactDetailId,
        { data: {} },
      );

      expect(personService.addToRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeContactDetail (single)", () => {
    it("should remove single contactDetail from person", async () => {
      personService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.removeContactDetail(
        { ...mockRequest, params: { personId: TEST_IDS.personId } } as any,
        mockReply,
        TEST_IDS.personId,
        TEST_IDS.contactDetailId,
      );

      expect(personService.removeFromRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalled();
    });
  });
});
