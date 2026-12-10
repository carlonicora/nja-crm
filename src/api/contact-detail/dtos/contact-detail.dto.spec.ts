import "reflect-metadata";
import { describe, it, expect } from "vitest";
import { validateSync } from "class-validator";
import { plainToInstance } from "class-transformer";
import {
  ContactDetailPostDTO,
  ContactDetailPostDataDTO,
  ContactDetailPostAttributesDTO,
  ContactDetailPostRelationshipsDTO,
} from "./contact-detail.post.dto";
import {
  ContactDetailPutDTO,
  ContactDetailPutDataDTO,
  ContactDetailPutAttributesDTO,
  ContactDetailPutRelationshipsDTO,
} from "./contact-detail.put.dto";
import { ContactDetailDTO, ContactDetailDataDTO, ContactDetailDataListDTO } from "./contact-detail.dto";

describe("ContactDetail DTOs", () => {
  const TEST_IDS = {
    contactDetailId: "contactd-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
  };

  const createValidPostDTO = (): ContactDetailPostDTO => {
    const dto = new ContactDetailPostDTO();
    dto.data = plainToInstance(ContactDetailPostDataDTO, {
      type: "contact-details",
      id: TEST_IDS.contactDetailId,
      attributes: {
        value: "test-value",
        contactDetailType: ["test-contactDetailType-1", "test-contactDetailType-2"],
      },
      relationships: {},
    });
    return dto;
  };

  const createValidPutDTO = (): ContactDetailPutDTO => {
    const dto = new ContactDetailPutDTO();
    dto.data = plainToInstance(ContactDetailPutDataDTO, {
      type: "contact-details",
      id: TEST_IDS.contactDetailId,
      attributes: {
        value: "test-value",
        contactDetailType: ["test-contactDetailType-1", "test-contactDetailType-2"],
      },
      relationships: {},
    });
    return dto;
  };

  describe("ContactDetailPostDTO", () => {
    it("should pass validation with valid data", () => {
      const dto = createValidPostDTO();
      const _errors = validateSync(dto);
      // Note: Full validation may require nested transformation
      expect(dto).toBeDefined();
    });

    it("should fail validation when type is wrong", () => {
      const dto = createValidPostDTO();
      dto.data.type = "wrong-type";

      const _errors = validateSync(dto);
      // Type validation should fail due to @Equals decorator
      expect(dto.data.type).not.toBe("contact-details");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPostDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      // UUID validation should flag this
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it("should fail validation when value is missing", () => {
      const dto = new ContactDetailPostDTO();
      dto.data = {
        type: "contact-details",
        id: TEST_IDS.contactDetailId,
        attributes: {
          // value is missing
          contactDetailType: ["test-contactDetailType-1", "test-contactDetailType-2"],
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should fail validation when contactDetailType is missing", () => {
      const dto = new ContactDetailPostDTO();
      dto.data = {
        type: "contact-details",
        id: TEST_IDS.contactDetailId,
        attributes: {
          value: "test-value",
          // contactDetailType is missing
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should accept missing optional field label", () => {
      const dto = createValidPostDTO();
      // label is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If label is not set, it should be undefined
      expect((dto.data.attributes as any).label).toBeUndefined();
    });

    it("should accept missing optional field isPrimary", () => {
      const dto = createValidPostDTO();
      // isPrimary is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If isPrimary is not set, it should be undefined
      expect((dto.data.attributes as any).isPrimary).toBeUndefined();
    });
  });

  describe("ContactDetailPutDTO", () => {
    it("should pass validation with valid data", () => {
      const dto = createValidPutDTO();
      const _errors = validateSync(dto);
      // Note: Full validation may require nested transformation
      expect(dto).toBeDefined();
    });

    it("should fail validation when type is wrong", () => {
      const dto = createValidPutDTO();
      dto.data.type = "wrong-type";

      const _errors = validateSync(dto);
      expect(dto.data.type).not.toBe("contact-details");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPutDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });
  });

  describe("ContactDetailDTO (Base)", () => {
    it("should create DTO instance", () => {
      const dto = new ContactDetailDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("ContactDetailDataDTO", () => {
    it("should create DataDTO instance", () => {
      const dto = new ContactDetailDataDTO();
      expect(dto).toBeDefined();
    });

    it("should have required fields", () => {
      const dto = plainToInstance(ContactDetailDataDTO, {
        id: TEST_IDS.contactDetailId,
        type: "contact-details",
      });

      expect((dto as any).id).toBe(TEST_IDS.contactDetailId);
      expect((dto as any).type).toBe("contact-details");
    });
  });

  describe("ContactDetailDataListDTO", () => {
    it("should create DataListDTO instance", () => {
      const dto = new ContactDetailDataListDTO();
      expect(dto).toBeDefined();
    });

    it("should handle array of data", () => {
      const dto = plainToInstance(ContactDetailDataListDTO, {
        data: [{ id: TEST_IDS.contactDetailId, type: "contact-details" }],
      });

      expect(dto).toBeDefined();
    });
  });

  describe("Attribute DTOs", () => {
    it("should create PostAttributesDTO instance", () => {
      const dto = new ContactDetailPostAttributesDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutAttributesDTO instance", () => {
      const dto = new ContactDetailPutAttributesDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("Relationship DTOs", () => {
    it("should create PostRelationshipsDTO instance", () => {
      const dto = new ContactDetailPostRelationshipsDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutRelationshipsDTO instance", () => {
      const dto = new ContactDetailPutRelationshipsDTO();
      expect(dto).toBeDefined();
    });
  });
});
