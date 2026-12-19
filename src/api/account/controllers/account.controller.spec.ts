import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { listRoutesOrderByFallback } from "../../__tests__/list-routes.helper";
import { assertBodiesTyped } from "../../common/decorate";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildAccountController } from "./account.controller";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { buildAccountDtos } from "../dtos/account.dtos";
import { AccountService } from "../services/account.service";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

describe("AccountController", () => {
  const descriptors = buildCrmDescriptors({});
  const AccountController = buildAccountController({}, descriptors, buildAccountDtos({}));
  let controller: any;
  let accountService: Mocked<AccountService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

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

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "accounts",
      id: TEST_IDS.accountId,
      attributes: MOCK_ACCOUNT,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "accounts",
        id: TEST_IDS.accountId,
        attributes: MOCK_ACCOUNT,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "accounts",
      attributes: {
        name: "test-name",
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "accounts",
      id: TEST_IDS.accountId,
      attributes: {
        name: "test-name",
        description: "test-description",
        website: "test-website",
        legal_address: "test-legal_address",
        image: "test-image",
        account_types: ["client"],
        industry: "test-industry",
        payment_terms: 100,
        currency: "test-currency",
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
    const mockAccountService = {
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
      findByRole: vi.fn(),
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
      controllers: [AccountController],
      providers: [
        {
          provide: AccountService,
          useValue: mockAccountService,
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

    controller = module.get(AccountController);
    accountService = module.get<AccountService>(AccountService) as Mocked<AccountService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("request bodies", () => {
    it("gives every @Body() parameter a DTO class, PATCH included", () => {
      expect(() => assertBodiesTyped(AccountController)).not.toThrow();
      const types = (key: string) => Reflect.getMetadata("design:paramtypes", AccountController.prototype, key);
      expect(types("create")[1].name).toBe("AccountPostDTO");
      expect(types("update")[2].name).toBe("AccountPutDTO");
      expect(types("patch")[2].name).toBe("AccountPatchDTO");
    });

    it("refuses to build without a PATCH DTO", () => {
      const { Patch: _patch, ...withoutPatch } = buildAccountDtos({});
      expect(() => buildAccountController({}, descriptors, withoutPatch)).toThrow(
        "nja-crm: AccountController.patch has no DTO for its @Body() parameter",
      );
    });
  });

  describe("list routes", () => {
    it("read sort and, for old callers, orderBy on every list route", () => {
      const routes = listRoutesOrderByFallback(AccountController);
      expect(Object.keys(routes)).toHaveLength(2);
      expect(Object.values(routes).every(Boolean)).toBe(true);
    });
  });

  describe("findAll", () => {
    it("should return a list of account entities", async () => {
      accountService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined, undefined);

      expect(accountService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      accountService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined, undefined);

      expect(accountService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      accountService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt", undefined);

      expect(accountService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });

    it("accepts the legacy orderBy as a fallback and forwards it to the service", async () => {
      accountService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined, undefined, "name DESC");

      expect(accountService.find).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: "name DESC", sort: undefined }),
      );
    });

    it("forwards both sort and orderBy, so the service uses sort and ignores orderBy", async () => {
      accountService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findAll(mockReply, {}, undefined, undefined, "-name", undefined, "name DESC");

      expect(accountService.find).toHaveBeenCalledWith(
        expect.objectContaining({ sort: "-name", orderBy: "name DESC" }),
      );
    });

    it("should call findByRole when role query param is provided", async () => {
      const mockResponse = { data: [] };
      accountService.findByRole = vi.fn().mockResolvedValue(mockResponse as any);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined, "supplier");

      expect(accountService.findByRole).toHaveBeenCalledWith(expect.objectContaining({ role: "supplier" }));
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it("passes the sort and the legacy orderBy to findByRole", async () => {
      accountService.findByRole = vi.fn().mockResolvedValue({ data: [] } as any);

      await controller.findAll(mockReply, {}, "acme", undefined, "-name", "client", "name DESC");

      expect(accountService.findByRole).toHaveBeenCalledWith(
        expect.objectContaining({ role: "client", term: "acme", query: {}, sort: "-name", orderBy: "name DESC" }),
      );
    });
  });

  describe("findById", () => {
    it("should return a single account entity", async () => {
      accountService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { accountId: TEST_IDS.accountId },
      } as unknown as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.accountId);

      expect(accountService.findById).toHaveBeenCalledWith({ id: TEST_IDS.accountId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new account entity", async () => {
      accountService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(accountService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("accounts");
    });
  });

  describe("update", () => {
    it("should update an existing account entity", async () => {
      accountService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      const requestWithParams = {
        ...mockRequest,
        params: { accountId: TEST_IDS.accountId },
      } as unknown as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(accountService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("accounts", TEST_IDS.accountId);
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
        params: { accountId: TEST_IDS.accountId },
      } as unknown as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(accountService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing account entity", async () => {
      accountService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { accountId: TEST_IDS.accountId },
      } as unknown as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.accountId);

      expect(accountService.delete).toHaveBeenCalledWith({ id: TEST_IDS.accountId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("accounts", TEST_IDS.accountId);
    });
  });

  describe("findByContactDetail", () => {
    it("should find account entities by contactDetail", async () => {
      accountService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByContactDetail(mockReply, TEST_IDS.contactDetailId, {}, undefined, undefined, undefined);

      expect(accountService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.account.relationshipKeys.contactDetail,
          id: TEST_IDS.contactDetailId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("forwards the sort and the legacy orderBy", async () => {
      accountService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findByContactDetail(
        mockReply,
        TEST_IDS.contactDetailId,
        {},
        undefined,
        undefined,
        "-name",
        "name DESC",
      );

      expect(accountService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({ sort: "-name", orderBy: "name DESC" }),
      );
    });
  });

  describe("addContactdetails", () => {
    it("should add contactDetail items to account", async () => {
      accountService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.addContactdetails(
        { ...mockRequest, params: { accountId: TEST_IDS.accountId } } as any,
        mockReply,
        TEST_IDS.accountId,
        {
          data: [{ id: TEST_IDS.contactDetailId, type: "contact-detail" }],
        },
      );

      expect(accountService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.accountId,
          relationship: descriptors.account.relationshipKeys.contactDetail,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeContactdetails", () => {
    it("should remove contactDetail items from account", async () => {
      accountService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.removeContactdetails(
        { ...mockRequest, params: { accountId: TEST_IDS.accountId } } as any,
        mockReply,
        TEST_IDS.accountId,
        {
          data: [{ id: TEST_IDS.contactDetailId, type: "contact-detail" }],
        },
      );

      expect(accountService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.accountId,
          relationship: descriptors.account.relationshipKeys.contactDetail,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addContactDetail (single)", () => {
    it("should add single contactDetail to account", async () => {
      accountService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.addContactDetail(
        { ...mockRequest, params: { accountId: TEST_IDS.accountId } } as any,
        mockReply,
        TEST_IDS.accountId,
        TEST_IDS.contactDetailId,
        { data: {} },
      );

      expect(accountService.addToRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeContactDetail (single)", () => {
    it("should remove single contactDetail from account", async () => {
      accountService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await controller.removeContactDetail(
        { ...mockRequest, params: { accountId: TEST_IDS.accountId } } as any,
        mockReply,
        TEST_IDS.accountId,
        TEST_IDS.contactDetailId,
      );

      expect(accountService.removeFromRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalled();
    });
  });
});
