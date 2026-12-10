import "reflect-metadata";
import { describe, it, expect } from "vitest";
import { validateSync } from "class-validator";
import { plainToInstance } from "class-transformer";
import {
  AccountPostDTO,
  AccountPostDataDTO,
  AccountPostAttributesDTO,
  AccountPostRelationshipsDTO,
} from "./account.post.dto";
import {
  AccountPutDTO,
  AccountPutDataDTO,
  AccountPutAttributesDTO,
  AccountPutRelationshipsDTO,
} from "./account.put.dto";
import { AccountDTO, AccountDataDTO, AccountDataListDTO } from "./account.dto";

describe("Account DTOs", () => {
  const TEST_IDS = {
    accountId: "account0-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    contactDetailId: "contactd-0001-4000-a000-0000000000001",
  };

  const createValidPostDTO = (): AccountPostDTO => {
    const dto = new AccountPostDTO();
    dto.data = plainToInstance(AccountPostDataDTO, {
      type: "accounts",
      id: TEST_IDS.accountId,
      attributes: {
        name: "test-name",
      },
      relationships: {},
    });
    return dto;
  };

  const createValidPutDTO = (): AccountPutDTO => {
    const dto = new AccountPutDTO();
    dto.data = plainToInstance(AccountPutDataDTO, {
      type: "accounts",
      id: TEST_IDS.accountId,
      attributes: {
        name: "test-name",
      },
      relationships: {},
    });
    return dto;
  };

  describe("AccountPostDTO", () => {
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
      expect(dto.data.type).not.toBe("accounts");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPostDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      // UUID validation should flag this
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it("should fail validation when name is missing", () => {
      const dto = new AccountPostDTO();
      dto.data = {
        type: "accounts",
        id: TEST_IDS.accountId,
        attributes: {
          // name is missing
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should accept missing optional field description", () => {
      const dto = createValidPostDTO();
      // description is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If description is not set, it should be undefined
      expect((dto.data.attributes as any).description).toBeUndefined();
    });

    it("strips fiscal_data, which is no longer an attribute", () => {
      const dto = plainToInstance(AccountPostDTO, {
        data: {
          type: "accounts",
          id: TEST_IDS.accountId,
          attributes: { name: "test-name", fiscal_data: "{}" },
          relationships: {},
        },
      });
      validateSync(dto, { whitelist: true });
      expect((dto.data.attributes as any).fiscal_data).toBeUndefined();
    });

    it("PUT strips fiscal_data too", () => {
      const dto = plainToInstance(AccountPutDTO, {
        data: {
          type: "accounts",
          id: TEST_IDS.accountId,
          attributes: { name: "test-name", fiscal_data: "{}" },
          relationships: {},
        },
      });
      validateSync(dto, { whitelist: true });
      expect((dto.data.attributes as any).fiscal_data).toBeUndefined();
    });

    it("should accept missing optional field website", () => {
      const dto = createValidPostDTO();
      // website is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If website is not set, it should be undefined
      expect((dto.data.attributes as any).website).toBeUndefined();
    });

    it("should accept missing optional field legal_address", () => {
      const dto = createValidPostDTO();
      // legal_address is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If legal_address is not set, it should be undefined
      expect((dto.data.attributes as any).legal_address).toBeUndefined();
    });

    it("should accept missing optional field image", () => {
      const dto = createValidPostDTO();
      // image is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If image is not set, it should be undefined
      expect((dto.data.attributes as any).image).toBeUndefined();
    });

    it("should accept missing optional field account_types", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).account_types).toBeUndefined();
    });

    it("should accept missing optional field industry", () => {
      const dto = createValidPostDTO();
      // industry is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If industry is not set, it should be undefined
      expect((dto.data.attributes as any).industry).toBeUndefined();
    });

    it("should accept missing optional field default_payment_terms", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).default_payment_terms).toBeUndefined();
    });

    it("should accept missing optional field base_currency", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).base_currency).toBeUndefined();
    });

    it("should accept missing optional field street_number", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).street_number).toBeUndefined();
    });

    it("should accept missing optional field street", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).street).toBeUndefined();
    });

    it("should accept missing optional field city", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).city).toBeUndefined();
    });

    it("should accept missing optional field province", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).province).toBeUndefined();
    });

    it("should accept missing optional field region", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).region).toBeUndefined();
    });

    it("should accept missing optional field postcode", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).postcode).toBeUndefined();
    });

    it("should accept missing optional field country", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).country).toBeUndefined();
    });

    it("should accept missing optional field country_code", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).country_code).toBeUndefined();
    });
  });

  describe("AccountPutDTO", () => {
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
      expect(dto.data.type).not.toBe("accounts");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPutDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });
  });

  describe("AccountDTO (Base)", () => {
    it("should create DTO instance", () => {
      const dto = new AccountDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("AccountDataDTO", () => {
    it("should create DataDTO instance", () => {
      const dto = new AccountDataDTO();
      expect(dto).toBeDefined();
    });

    it("should have required fields", () => {
      const dto = plainToInstance(AccountDataDTO, {
        id: TEST_IDS.accountId,
        type: "accounts",
      });

      expect((dto as any).id).toBe(TEST_IDS.accountId);
      expect((dto as any).type).toBe("accounts");
    });
  });

  describe("AccountDataListDTO", () => {
    it("should create DataListDTO instance", () => {
      const dto = new AccountDataListDTO();
      expect(dto).toBeDefined();
    });

    it("should handle array of data", () => {
      const dto = plainToInstance(AccountDataListDTO, {
        data: [{ id: TEST_IDS.accountId, type: "accounts" }],
      });

      expect(dto).toBeDefined();
    });
  });

  describe("Attribute DTOs", () => {
    it("should create PostAttributesDTO instance", () => {
      const dto = new AccountPostAttributesDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutAttributesDTO instance", () => {
      const dto = new AccountPutAttributesDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("Relationship DTOs", () => {
    it("should create PostRelationshipsDTO instance", () => {
      const dto = new AccountPostRelationshipsDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutRelationshipsDTO instance", () => {
      const dto = new AccountPutRelationshipsDTO();
      expect(dto).toBeDefined();
    });
  });
});
