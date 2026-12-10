import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { ConflictException, NotFoundException, ForbiddenException } from "@nestjs/common";
import type { CrmBeforeDeleteGuard } from "../../config/crm.config";
import { AccountService } from "./account.service";
import { ACCOUNT_DESCRIPTOR, CRM_BEFORE_DELETE_ACCOUNT, CRM_CONFIG } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { AccountRepository } from "../repositories/account.repository";
import { AuditService, JsonApiService, S3ClientKeyService } from "@carlonicora/nestjs-neo4jsonapi";

describe("AccountService", () => {
  const descriptors = buildCrmDescriptors({});

  let service: AccountService;
  let repository: Mocked<AccountRepository>;
  let s3ClientKeys: Mocked<Pick<S3ClientKeyService, "assertClientKey">>;
  let jsonApiService: Mocked<JsonApiService>;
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

  beforeEach(async () => {
    const mockRepository = {
      find: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      removeToOneRelationship: vi.fn().mockResolvedValue(undefined),
      findByRelated: vi.fn(),
      findByRole: vi.fn(),
      addToRelationship: vi.fn(),
      removeFromRelationship: vi.fn(),
      setNameEmbedding: vi.fn().mockResolvedValue(undefined),
    };

    const mockJsonApiService = {
      buildSingle: vi.fn(),
      buildList: vi.fn(),
      cursor: vi.fn(),
      serialiseMany: vi.fn(),
    };

    const mockClsService = {
      get: vi.fn(),
      set: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountService,
        { provide: ACCOUNT_DESCRIPTOR, useValue: descriptors.account },
        { provide: CRM_CONFIG, useValue: {} },
        {
          provide: AccountRepository,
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
          provide: S3ClientKeyService,
          useValue: { assertClientKey: vi.fn().mockResolvedValue(undefined) },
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

    service = module.get<AccountService>(AccountService);
    repository = module.get<AccountRepository>(AccountRepository) as Mocked<AccountRepository>;
    s3ClientKeys = module.get(S3ClientKeyService) as unknown as Mocked<Pick<S3ClientKeyService, "assertClientKey">>;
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
    it("should return a list of account entities", async () => {
      repository.find.mockResolvedValue({
        data: [MOCK_ACCOUNT],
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
    it("should return a single account entity", async () => {
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.findById({ id: TEST_IDS.accountId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.accountId });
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

  describe("findAccountRecord", () => {
    it("returns the repository record", async () => {
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      await expect(service.findAccountRecord({ id: TEST_IDS.accountId })).resolves.toBe(MOCK_ACCOUNT);
      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.accountId });
    });

    it("lets a forbidden or missing account throw instead of answering null", async () => {
      repository.findById.mockRejectedValue(new ForbiddenException());
      await expect(service.findAccountRecord({ id: TEST_IDS.accountId })).rejects.toThrow(ForbiddenException);
    });
  });

  describe("create", () => {
    it("should create a new account entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.create({
        id: TEST_IDS.accountId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.accountId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.accountId,
          type: "accounts",
          attributes: {},
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing account entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.put({
        id: TEST_IDS.accountId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.accountId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.accountId,
          type: "accounts",
          attributes: {},
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing account entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patch({
        id: TEST_IDS.accountId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.accountId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.accountId,
          type: "accounts",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing account entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_ACCOUNT,
        company: { id: TEST_IDS.companyId },
      } as any);
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.accountId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.accountId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.accountId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_ACCOUNT,
        company: { id: "different-company-id" },
      } as any);

      await expect(service.delete({ id: TEST_IDS.accountId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("deletes when no guard is configured", async () => {
      repository.findById.mockResolvedValue({ ...MOCK_ACCOUNT, company: { id: TEST_IDS.companyId } } as any);

      await service.delete({ id: "a1" });

      expect(repository.delete).toHaveBeenCalledWith({ id: "a1" });
    });
  });

  describe("findByRelated - contactDetail", () => {
    it("should find account entities by contactDetail ID", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [MOCK_ACCOUNT],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findByRelated({
        relationship: descriptors.account.relationshipKeys.contactDetail,
        id: TEST_IDS.contactDetailId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.account.relationshipKeys.contactDetail,
          id: TEST_IDS.contactDetailId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no account entities found", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [],
        meta: { total: 0 },
      } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      const result = await service.findByRelated({
        relationship: descriptors.account.relationshipKeys.contactDetail,
        id: TEST_IDS.contactDetailId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("addToRelationshipFromDTO - contactDetail", () => {
    it("should add contactDetail items to account", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.accountId,
        relationship: descriptors.account.relationshipKeys.contactDetail,
        data: [{ id: TEST_IDS.contactDetailId, type: "contact-detail" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.accountId,
          relationship: descriptors.account.relationshipKeys.contactDetail,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - contactDetail", () => {
    it("should remove contactDetail items from account", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.accountId,
        relationship: descriptors.account.relationshipKeys.contactDetail,
        data: [{ id: TEST_IDS.contactDetailId, type: "contact-detail" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.accountId,
          relationship: descriptors.account.relationshipKeys.contactDetail,
          itemIds: [TEST_IDS.contactDetailId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("findByRole", () => {
    it("should delegate to repository and serialise response", async () => {
      const mockAccounts = [MOCK_ACCOUNT];
      (repository.findByRole as any) = vi.fn().mockResolvedValue(mockAccounts as any);
      jsonApiService.buildList.mockResolvedValue({ data: [] } as any);

      await service.findByRole({ role: "supplier", query: {} });

      expect(repository.findByRole).toHaveBeenCalledWith(expect.objectContaining({ role: "supplier" }));
      expect(jsonApiService.buildList).toHaveBeenCalled();
    });

    it("parses the sort into orderByFields for the repository", async () => {
      (repository.findByRole as any) = vi.fn().mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [] } as any);

      await service.findByRole({ role: "supplier", term: "acme", query: {}, sort: "-createdAt" });

      expect(repository.findByRole.mock.calls[0][0]).toEqual(
        expect.objectContaining({ orderByFields: [{ field: "createdAt", direction: "desc" }] }),
      );
      expect(repository.findByRole.mock.calls[0][0]).not.toHaveProperty("orderBy");
    });

    it("falls back to the legacy orderBy when no sort is sent", async () => {
      (repository.findByRole as any) = vi.fn().mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [] } as any);

      await service.findByRole({ role: "supplier", query: {}, orderBy: "createdAt DESC" });

      expect(repository.findByRole.mock.calls[0][0]).toEqual(
        expect.objectContaining({ orderByFields: [{ field: "createdAt", direction: "desc" }] }),
      );
    });

    it("uses the sort over the legacy orderBy when both are sent", async () => {
      (repository.findByRole as any) = vi.fn().mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [] } as any);

      await service.findByRole({ role: "supplier", query: {}, sort: "updatedAt", orderBy: "createdAt DESC" });

      expect(repository.findByRole.mock.calls[0][0]).toEqual(
        expect.objectContaining({ orderByFields: [{ field: "updatedAt", direction: "asc" }] }),
      );
    });

    it("leaves orderByFields empty without a sort, so the repository orders by name", async () => {
      (repository.findByRole as any) = vi.fn().mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [] } as any);

      await service.findByRole({ role: "supplier", query: {} });

      expect(repository.findByRole.mock.calls[0][0].orderByFields).toBeUndefined();
    });

    it("refuses a sort on a field that is not sortable", async () => {
      (repository.findByRole as any) = vi.fn().mockResolvedValue([]);

      await expect(service.findByRole({ role: "supplier", query: {}, sort: "notAField" })).rejects.toThrow();
      expect(repository.findByRole).not.toHaveBeenCalled();
    });
  });

  describe("removeToOneRelationship", () => {
    it("delegates to the repository once the account is visible", async () => {
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      await service.removeToOneRelationship({ id: "a1", key: "taxRate", linkedId: "t1" });

      expect(repository.removeToOneRelationship).toHaveBeenCalledWith({ id: "a1", key: "taxRate", linkedId: "t1" });
    });
  });

  describe("AccountService — name embedding", () => {
    it("calls setNameEmbedding with composed source after create", async () => {
      repository.create.mockResolvedValue(undefined as any);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);
      repository.setNameEmbedding.mockResolvedValue(undefined);

      await service.create({ id: "a1", name: "Faby and Carlo" });

      expect(repository.setNameEmbedding).toHaveBeenCalledWith({
        id: "a1",
        sourceText: "Faby and Carlo",
      });
    });

    it("calls setNameEmbedding with composed source after put", async () => {
      repository.put.mockResolvedValue(undefined as any);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);
      repository.setNameEmbedding.mockResolvedValue(undefined);

      await service.put({ id: "a1", name: "Faby and Carlo" });

      expect(repository.setNameEmbedding).toHaveBeenCalledWith({
        id: "a1",
        sourceText: "Faby and Carlo",
      });
    });

    it("calls setNameEmbedding with composed source after patch", async () => {
      repository.patch.mockResolvedValue(undefined as any);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);
      repository.setNameEmbedding.mockResolvedValue(undefined);

      await service.patch({ id: "a1", name: "Renamed Account" });

      expect(repository.setNameEmbedding).toHaveBeenCalledWith({
        id: "a1",
        sourceText: "Renamed Account",
      });
    });

    it("calls setNameEmbedding with empty source when patch does not include name", async () => {
      repository.patch.mockResolvedValue(undefined as any);
      repository.findById.mockResolvedValue(MOCK_ACCOUNT as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);
      repository.setNameEmbedding.mockResolvedValue(undefined);

      await service.patch({ id: "a1", status: "client" });

      expect(repository.setNameEmbedding).toHaveBeenCalledWith({
        id: "a1",
        sourceText: "",
      });
    });
  });

  describe("client-supplied S3 key (image)", () => {
    const FOREIGN_KEY = "companies/company-other/accounts/x1/x1.png";
    const dto = () => ({
      id: "11111111-1111-4111-a111-111111111111",
      type: "accounts",
      attributes: { image: FOREIGN_KEY },
    });

    it("createFromDTO checks the key, and writes nothing when the check refuses it (403)", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValueOnce(new ForbiddenException("You cannot reference this file."));

      await expect(service.createFromDTO({ data: dto() as any })).rejects.toThrow(ForbiddenException);

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: FOREIGN_KEY, folder: "accounts" });
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("putFromDTO checks the key, and writes nothing when the check refuses it (403)", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValueOnce(new ForbiddenException("You cannot reference this file."));

      await expect(service.putFromDTO({ data: dto() as any })).rejects.toThrow(ForbiddenException);

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: FOREIGN_KEY, folder: "accounts" });
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("patchFromDTO checks the key, and writes nothing when the check refuses it (403)", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValueOnce(new ForbiddenException("You cannot reference this file."));

      await expect(service.patchFromDTO({ data: dto() as any })).rejects.toThrow(ForbiddenException);

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: FOREIGN_KEY, folder: "accounts" });
      expect(repository.patch).not.toHaveBeenCalled();
    });
  });

  describe("delete with a configured guard", () => {
    let guardedService: AccountService;
    let guardedRepository: Mocked<AccountRepository>;
    let guard: { beforeDelete: ReturnType<typeof vi.fn> };

    beforeEach(async () => {
      guard = { beforeDelete: vi.fn() };
      const guardedModule: TestingModule = await Test.createTestingModule({
        providers: [
          AccountService,
          { provide: ACCOUNT_DESCRIPTOR, useValue: descriptors.account },
          { provide: CRM_CONFIG, useValue: {} },
          { provide: CRM_BEFORE_DELETE_ACCOUNT, useValue: guard as CrmBeforeDeleteGuard },
          {
            provide: AccountRepository,
            useValue: {
              findById: vi.fn().mockResolvedValue({ ...MOCK_ACCOUNT, company: { id: TEST_IDS.companyId } }),
              delete: vi.fn().mockResolvedValue(undefined),
            },
          },
          { provide: JsonApiService, useValue: { buildSingle: vi.fn(), buildList: vi.fn() } },
          { provide: ClsService, useValue: { get: clsService.get, set: vi.fn() } },
          { provide: S3ClientKeyService, useValue: { assertClientKey: vi.fn().mockResolvedValue(undefined) } },
          { provide: AuditService, useValue: { logDelete: vi.fn() } },
        ],
      }).compile();

      guardedService = guardedModule.get<AccountService>(AccountService);
      guardedRepository = guardedModule.get<AccountRepository>(AccountRepository) as Mocked<AccountRepository>;
    });

    it("asks the guard first", async () => {
      guard.beforeDelete.mockResolvedValue(undefined);
      await guardedService.delete({ id: "a1" });
      expect(guard.beforeDelete).toHaveBeenCalledWith({ id: "a1" });
      expect(guard.beforeDelete.mock.invocationCallOrder[0]).toBeLessThan(
        guardedRepository.delete.mock.invocationCallOrder[0],
      );
    });

    it("does not delete when the guard throws", async () => {
      guard.beforeDelete.mockRejectedValue(new ConflictException({ code: "ACCOUNT_HAS_INVOICES" }));
      await expect(guardedService.delete({ id: "a1" })).rejects.toMatchObject({
        response: { code: "ACCOUNT_HAS_INVOICES" },
      });
      expect(guardedRepository.delete).not.toHaveBeenCalled();
    });
  });
});
