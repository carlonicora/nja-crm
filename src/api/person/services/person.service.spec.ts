import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { NotFoundException, ForbiddenException } from "@nestjs/common";
import { PersonService } from "./person.service";
import { PERSON_DESCRIPTOR, CRM_CONFIG } from "../../config/crm.config";
import { buildCrmDescriptors } from "../../config/crm.descriptors";
import { PersonRepository } from "../repositories/person.repository";
import { AuditService, JsonApiService, S3ClientKeyService } from "@carlonicora/nestjs-neo4jsonapi";

describe("PersonService", () => {
  const descriptors = buildCrmDescriptors({});

  let service: PersonService;
  let repository: Mocked<PersonRepository>;
  let s3ClientKeys: Mocked<Pick<S3ClientKeyService, "assertClientKey">>;
  let jsonApiService: Mocked<JsonApiService>;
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
      setNameEmbedding: vi.fn().mockResolvedValue(undefined),
      patchImage: vi.fn().mockResolvedValue(undefined),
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
        PersonService,
        { provide: PERSON_DESCRIPTOR, useValue: descriptors.person },
        { provide: CRM_CONFIG, useValue: {} },
        {
          provide: PersonRepository,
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

    service = module.get<PersonService>(PersonService);
    repository = module.get<PersonRepository>(PersonRepository) as Mocked<PersonRepository>;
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
    it("should return a list of person entities", async () => {
      repository.find.mockResolvedValue({
        data: [MOCK_PERSON],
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
    it("should return a single person entity", async () => {
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.findById({ id: TEST_IDS.personId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.personId });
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
    it("should create a new person entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.create({
        id: TEST_IDS.personId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.personId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.personId,
          type: "persons",
          attributes: {},
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing person entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.put({
        id: TEST_IDS.personId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.personId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.personId,
          type: "persons",
          attributes: {},
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing person entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patch({
        id: TEST_IDS.personId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.personId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.personId,
          type: "persons",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing person entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_PERSON,
        company: { id: TEST_IDS.companyId },
      } as any);
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.personId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.personId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.personId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_PERSON,
        company: { id: "different-company-id" },
      } as any);

      await expect(service.delete({ id: TEST_IDS.personId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("findByRelated - account", () => {
    it("should find person entities by account ID", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [MOCK_PERSON],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findByRelated({
        relationship: descriptors.person.relationshipKeys.account,
        id: TEST_IDS.accountId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.person.relationshipKeys.account,
          id: TEST_IDS.accountId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no person entities found", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [],
        meta: { total: 0 },
      } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      const result = await service.findByRelated({
        relationship: descriptors.person.relationshipKeys.account,
        id: TEST_IDS.accountId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - contactDetail", () => {
    it("should find person entities by contactDetail ID", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [MOCK_PERSON],
        meta: { total: 1 },
      } as any);
      jsonApiService.buildList.mockReturnValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findByRelated({
        relationship: descriptors.person.relationshipKeys.contactDetail,
        id: TEST_IDS.contactDetailId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: descriptors.person.relationshipKeys.contactDetail,
          id: TEST_IDS.contactDetailId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no person entities found", async () => {
      repository.findByRelated.mockResolvedValue({
        data: [],
        meta: { total: 0 },
      } as any);
      jsonApiService.buildList.mockReturnValue({ data: [], meta: { total: 0 } } as any);

      const result = await service.findByRelated({
        relationship: descriptors.person.relationshipKeys.contactDetail,
        id: TEST_IDS.contactDetailId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("addToRelationshipFromDTO - contactDetail", () => {
    it("should add contactDetail items to person", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.personId,
        relationship: descriptors.person.relationshipKeys.contactDetail,
        data: [{ id: TEST_IDS.contactDetailId, type: "contact-detail" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.personId,
          relationship: descriptors.person.relationshipKeys.contactDetail,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - contactDetail", () => {
    it("should remove contactDetail items from person", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.personId,
        relationship: descriptors.person.relationshipKeys.contactDetail,
        data: [{ id: TEST_IDS.contactDetailId, type: "contact-detail" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.personId,
          relationship: descriptors.person.relationshipKeys.contactDetail,
          itemIds: [TEST_IDS.contactDetailId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("PersonService — name embedding", () => {
    it("calls setNameEmbedding with composed source after create", async () => {
      repository.create.mockResolvedValue(undefined as any);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);
      repository.setNameEmbedding.mockResolvedValue(undefined);

      await service.create({ id: TEST_IDS.personId, first_name: "Mario", last_name: "Rossi" });

      expect(repository.setNameEmbedding).toHaveBeenCalledWith({
        id: TEST_IDS.personId,
        sourceText: "Mario Rossi",
      });
    });

    it("calls setNameEmbedding with composed source after put", async () => {
      repository.put.mockResolvedValue(undefined as any);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);
      repository.setNameEmbedding.mockResolvedValue(undefined);

      await service.put({ id: TEST_IDS.personId, first_name: "Mario", last_name: "Rossi" });

      expect(repository.setNameEmbedding).toHaveBeenCalledWith({
        id: TEST_IDS.personId,
        sourceText: "Mario Rossi",
      });
    });

    it("calls setNameEmbedding with composed source after patch with name fields", async () => {
      repository.patch.mockResolvedValue(undefined as any);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);
      repository.setNameEmbedding.mockResolvedValue(undefined);

      await service.patch({ id: TEST_IDS.personId, first_name: "Mario", last_name: "Rossi" });

      expect(repository.setNameEmbedding).toHaveBeenCalledWith({
        id: TEST_IDS.personId,
        sourceText: "Mario Rossi",
      });
    });

    it("calls setNameEmbedding with empty source when patch does not include name fields", async () => {
      repository.patch.mockResolvedValue(undefined as any);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);
      repository.setNameEmbedding.mockResolvedValue(undefined);

      await service.patch({ id: TEST_IDS.personId, department: "Engineering" });

      expect(repository.setNameEmbedding).toHaveBeenCalledWith({
        id: TEST_IDS.personId,
        sourceText: "",
      });
    });
  });

  // The image is written only through the dedicated image route: a full update (PUT) that does not carry
  // it must not null the stored photo, and one that carries it must not write it either.
  describe("image on the generic writes", () => {
    it("putFromDTO without image leaves image untouched", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      await service.putFromDTO({
        data: { id: TEST_IDS.personId, type: "persons", attributes: { first_name: "Ada" } },
      });

      expect(repository.put).toHaveBeenCalledTimes(1);
      expect(repository.put.mock.calls[0][0]).not.toHaveProperty("image");
      expect(repository.put.mock.calls[0][0]).toHaveProperty("first_name", "Ada");
    });

    it("patchFromDTO does not write image", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      await service.patchFromDTO({
        data: { id: TEST_IDS.personId, type: "persons", attributes: { image: "companies/c1/persons/p1/p1.png" } },
      });

      expect(repository.patch.mock.calls[0][0]).not.toHaveProperty("image");
    });

    it("createFromDTO still writes image", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      await service.createFromDTO({
        data: { id: TEST_IDS.personId, type: "persons", attributes: { image: "companies/c1/persons/p1/p1.png" } },
      });

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ image: "companies/c1/persons/p1/p1.png" }),
      );
    });
  });

  describe("patchImage", () => {
    const KEY = "companies/c1/persons/p1/p1.png";

    it("checks the key, writes only the image, and returns the person", async () => {
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      const result = await service.patchImage({
        data: { id: TEST_IDS.personId, type: "persons", attributes: { image: KEY } },
      });

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: KEY, folder: "persons" });
      expect(repository.patchImage).toHaveBeenCalledWith({ id: TEST_IDS.personId, image: KEY });
      expect(repository.put).not.toHaveBeenCalled();
      expect(repository.patch).not.toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });

    it("writes nothing when the key check refuses it (403)", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValueOnce(new ForbiddenException("You cannot reference this file."));

      await expect(
        service.patchImage({ data: { id: TEST_IDS.personId, type: "persons", attributes: { image: KEY } } }),
      ).rejects.toThrow(ForbiddenException);

      expect(repository.patchImage).not.toHaveBeenCalled();
    });

    it("removes the image with an empty string", async () => {
      repository.findById.mockResolvedValue(MOCK_PERSON as any);
      jsonApiService.buildSingle.mockReturnValue(MOCK_JSONAPI_RESPONSE as any);

      await service.patchImage({ data: { id: TEST_IDS.personId, type: "persons", attributes: { image: "" } } });

      expect(repository.patchImage).toHaveBeenCalledWith({ id: TEST_IDS.personId, image: "" });
    });
  });

  describe("client-supplied S3 key (image)", () => {
    const FOREIGN_KEY = "companies/company-other/persons/x1/x1.png";
    const dto = () => ({
      id: "11111111-1111-4111-a111-111111111111",
      type: "persons",
      attributes: { image: FOREIGN_KEY },
    });

    it("createFromDTO checks the key, and writes nothing when the check refuses it (403)", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValueOnce(new ForbiddenException("You cannot reference this file."));

      await expect(service.createFromDTO({ data: dto() as any })).rejects.toThrow(ForbiddenException);

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: FOREIGN_KEY, folder: "persons" });
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("putFromDTO checks the key, and writes nothing when the check refuses it (403)", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValueOnce(new ForbiddenException("You cannot reference this file."));

      await expect(service.putFromDTO({ data: dto() as any })).rejects.toThrow(ForbiddenException);

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: FOREIGN_KEY, folder: "persons" });
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("patchFromDTO checks the key, and writes nothing when the check refuses it (403)", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValueOnce(new ForbiddenException("You cannot reference this file."));

      await expect(service.patchFromDTO({ data: dto() as any })).rejects.toThrow(ForbiddenException);

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: FOREIGN_KEY, folder: "persons" });
      expect(repository.patch).not.toHaveBeenCalled();
    });
  });
});
